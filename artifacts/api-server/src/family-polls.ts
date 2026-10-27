import type { Express, RequestHandler } from "express";
import { and, eq, desc, inArray } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { families, familyMembers, familyPolls, familyPollVotes, type FamilyMember, type FamilyPoll } from "@workspace/db";
import { familyPollInputSchema, familyPollVoteSchema, type FamilyPollInput, type FamilyPollView } from "@workspace/legacy-shared/family-polls";
import { canMemberAct } from "@shared/member-selection";
import { hasFeature } from "@shared/tier-config";
import { db } from "./db";
import { broadcastToFamily } from "./websocket";
import { logger } from "./lib/logger";

export class PollError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type PollActor = Pick<FamilyMember, "id" | "familyName">;

/** Family-first lock order serializes close/vote/reset, including a reset racing a creation. */
async function withPollFamily<T>(actor: PollActor, write: boolean, run: (tx: Tx, member: FamilyMember, members: FamilyMember[]) => Promise<T>): Promise<T> {
  return db.transaction(async tx => {
    const [family] = await tx.select().from(families)
      .where(eq(families.familyName, actor.familyName)).for(write ? "update" : "share");
    if (!family) throw new PollError(404, "family_not_found");
    const members = await tx.select().from(familyMembers).where(eq(familyMembers.familyName, actor.familyName));
    const member = members.find(m => m.id === actor.id);
    if (!member || !canMemberAct(family, members, member.id)) throw new PollError(403, "member_inactive");
    const trial = !!family.trialEndsAt && family.trialEndsAt > new Date();
    if (!trial && !hasFeature(family.subscriptionTier, "familyGoals")) throw new PollError(403, "family_subscription_required");
    return run(tx, member, members.filter(m => canMemberAct(family, members, m.id)));
  });
}

function requireParent(member: FamilyMember) {
  if (member.role !== "parent") throw new PollError(403, "parents_only");
}

async function getPoll(tx: Tx, familyName: string, id: string) {
  const [poll] = await tx.select().from(familyPolls)
    .where(and(eq(familyPolls.id, id), eq(familyPolls.familyName, familyName)));
  if (!poll) throw new PollError(404, "poll_not_found");
  return poll;
}

export function serializePoll(
  poll: FamilyPoll,
  member: FamilyMember,
  eligibleMembers: FamilyMember[],
  votes: Array<{ memberId: string; optionId: string }>,
): FamilyPollView {
  const eligible = eligibleMembers.filter(m => poll.parentsParticipate || m.role === "child");
  const ownVote = votes.find(v => v.memberId === member.id);
  const visible = !!poll.closedAt || poll.resultsVisibility === "immediate";
  const counts = Object.fromEntries(poll.options.map(option => [option.id, 0]));
  for (const vote of votes) if (Object.hasOwn(counts, vote.optionId)) counts[vote.optionId]++;
  return {
    id: poll.id, question: poll.question, kind: poll.kind, options: poll.options,
    resultsVisibility: poll.resultsVisibility, parentsParticipate: poll.parentsParticipate,
    createdAt: poll.createdAt.toISOString(), closedAt: poll.closedAt?.toISOString() ?? null,
    ownOptionId: ownVote?.optionId ?? null,
    canVote: !poll.closedAt && eligible.some(m => m.id === member.id),
    eligibleCount: eligible.length,
    results: visible ? { counts, totalVotes: votes.length } : null,
  };
}

export async function listFamilyPolls(actor: PollActor): Promise<FamilyPollView[]> {
  return withPollFamily(actor, false, async (tx, member, members) => {
    const polls = await tx.select().from(familyPolls)
      .where(eq(familyPolls.familyName, member.familyName)).orderBy(desc(familyPolls.createdAt), desc(familyPolls.id));
    if (!polls.length) return [];
    const votes = await tx.select().from(familyPollVotes).where(inArray(familyPollVotes.pollId, polls.map(p => p.id)));
    return polls.map(poll => serializePoll(poll, member, members, votes.filter(v => v.pollId === poll.id)));
  });
}

export async function createFamilyPoll(actor: PollActor, input: FamilyPollInput) {
  const data = familyPollInputSchema.parse(input);
  return withPollFamily(actor, true, async (tx, member) => {
    requireParent(member);
    const options = data.kind === "yes_no"
      ? [{ id: "yes", label: "yes" }, { id: "no", label: "no" }]
      : data.options!.map(label => ({ id: randomUUID(), label }));
    const [poll] = await tx.insert(familyPolls).values({
      familyName: member.familyName, createdBy: member.id, question: data.question,
      kind: data.kind, options, resultsVisibility: data.resultsVisibility, parentsParticipate: data.parentsParticipate,
    }).returning({ id: familyPolls.id });
    return poll;
  });
}

export async function voteFamilyPoll(actor: PollActor, id: string, optionId: string) {
  return withPollFamily(actor, true, async (tx, member, members) => {
    const poll = await getPoll(tx, member.familyName, id);
    if (poll.closedAt) throw new PollError(409, "poll_closed");
    if (!poll.parentsParticipate && member.role === "parent") throw new PollError(403, "children_only");
    if (!poll.options.some(option => option.id === optionId)) throw new PollError(400, "invalid_option");
    await tx.insert(familyPollVotes).values({ pollId: poll.id, memberId: member.id, optionId })
      .onConflictDoUpdate({
        target: [familyPollVotes.pollId, familyPollVotes.memberId],
        set: { optionId, updatedAt: new Date() },
      });
    const eligible = members.filter(m => poll.parentsParticipate || m.role === "child");
    const votes = await tx.select({ memberId: familyPollVotes.memberId }).from(familyPollVotes)
      .where(eq(familyPollVotes.pollId, poll.id));
    const voters = new Set(votes.map(v => v.memberId));
    // The family write lock keeps the final vote and closure atomic, including
    // simultaneous votes and a parent closing the poll at the same time.
    if (eligible.length > 0 && eligible.every(m => voters.has(m.id))) {
      await tx.update(familyPolls).set({ closedAt: new Date() }).where(eq(familyPolls.id, poll.id));
    }
  });
}

export async function closeFamilyPoll(actor: PollActor, id: string) {
  return withPollFamily(actor, true, async (tx, member) => {
    requireParent(member);
    const poll = await getPoll(tx, member.familyName, id);
    if (!poll.closedAt) await tx.update(familyPolls).set({ closedAt: new Date() }).where(eq(familyPolls.id, poll.id));
  });
}

export async function deleteFamilyPoll(actor: PollActor, id: string) {
  return withPollFamily(actor, true, async (tx, member) => {
    requireParent(member);
    const poll = await getPoll(tx, member.familyName, id);
    await tx.delete(familyPolls).where(eq(familyPolls.id, poll.id));
  });
}

export function registerFamilyPollRoutes(
  app: Express,
  authenticate: RequestHandler,
  resolve: (req: any) => Promise<{ member: FamilyMember } | null>,
) {
  const handler = (action: "list" | "create" | "vote" | "close" | "delete"): RequestHandler => async (req, res) => {
    try {
      // TV has a deliberately separate feature surface and cannot access these endpoints.
      if ((req as any).user?.tvSession) throw new PollError(403, "unsupported_device");
      const current = await resolve(req);
      if (!current?.member) throw new PollError(401, "unauthorized");
      const actor = current.member;
      // This is an expectation, not an identity override. It rejects stale UI requests
      // after another tab or device changed the session's active member.
      if (req.get("X-Poll-Member-Id") !== actor.id) throw new PollError(409, "member_changed");
      res.setHeader("Cache-Control", "no-store");
      if (action === "list") {
        res.json(await listFamilyPolls(actor));
        return;
      }
      if (action === "create") {
        const input = familyPollInputSchema.safeParse(req.body);
        if (!input.success) throw new PollError(400, "invalid_poll");
        const poll = await createFamilyPoll(actor, input.data);
        broadcastToFamily(actor.familyName, { type: "family-poll-changed" });
        res.status(201).json(poll);
        return;
      }
      const id = String(req.params.id);
      if (action === "vote") {
        const vote = familyPollVoteSchema.safeParse(req.body);
        if (!vote.success) throw new PollError(400, "invalid_option");
        await voteFamilyPoll(actor, id, vote.data.optionId);
      } else if (action === "close") await closeFamilyPoll(actor, id);
      else await deleteFamilyPoll(actor, id);
      // Never broadcast answers or tallies, even when current results are public.
      broadcastToFamily(actor.familyName, { type: "family-poll-changed" });
      res.json({ ok: true });
    } catch (error) {
      if (error instanceof PollError) {
        res.status(error.status).json({ message: error.code, code: error.code });
        return;
      }
      logger.error({ err: error }, "Family poll request failed");
      res.status(500).json({ message: "poll_request_failed", code: "poll_request_failed" });
    }
  };
  app.get("/api/family-polls", authenticate, handler("list"));
  app.post("/api/family-polls", authenticate, handler("create"));
  app.post("/api/family-polls/:id/vote", authenticate, handler("vote"));
  app.post("/api/family-polls/:id/close", authenticate, handler("close"));
  app.delete("/api/family-polls/:id", authenticate, handler("delete"));
}
