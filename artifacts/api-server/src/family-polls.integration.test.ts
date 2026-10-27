import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import type { FamilyMember } from "@workspace/db";

// Opt-in only: creates exclusively synthetic families, never touches existing households.
describe.skipIf(process.env.RUN_POLL_DB_TESTS !== "1")("family polls database lifecycle", () => {
  let db: typeof import("./db").db;
  let pool: typeof import("./db").pool;
  let schema: typeof import("@workspace/db");
  let api: typeof import("./family-polls");
  let eq: typeof import("drizzle-orm").eq;
  let parent: FamilyMember, child: FamilyMember, secondChild: FamilyMember, outsider: FamilyMember;
  let hiddenId: string;
  const familyName = `Poll QA ${randomUUID()}`;
  const otherFamily = `Poll QA ${randomUUID()}`;

  beforeAll(async () => {
    ({ db, pool } = await import("./db"));
    schema = await import("@workspace/db");
    ({ eq } = await import("drizzle-orm"));
    api = await import("./family-polls");
    const { ensureFamilyPollTables } = await import("./family-poll-migration");
    await ensureFamilyPollTables();
    await db.insert(schema.families).values([
      { familyName, joinCode: randomUUID().slice(0, 6), subscriptionTier: "family_hero" },
      { familyName: otherFamily, joinCode: randomUUID().slice(0, 6), subscriptionTier: "family_hero" },
    ]);
    [parent, child, secondChild, outsider] = await db.insert(schema.familyMembers).values([
      { familyName, displayName: "Poll QA Parent", role: "parent" },
      { familyName, displayName: "Poll QA Child", role: "child" },
      { familyName, displayName: "Poll QA Second Child", role: "child" },
      { familyName: otherFamily, displayName: "Poll QA Outsider", role: "parent" },
    ]).returning();
  }, 30000);

  afterAll(async () => {
    if (!db) return;
    await db.delete(schema.families).where(eq(schema.families.familyName, familyName));
    await db.delete(schema.families).where(eq(schema.families.familyName, otherFamily));
    await pool.end();
  });

  it("creates a hidden children-only poll and rejects child creation", async () => {
    const input = { question: "Schwimmen?", kind: "yes_no" as const, resultsVisibility: "after_close" as const, parentsParticipate: false };
    await expect(api.createFamilyPoll(child, input)).rejects.toMatchObject({ status: 403, code: "parents_only" });
    hiddenId = (await api.createFamilyPoll(parent, input)).id;
    expect((await api.listFamilyPolls(parent))[0]).toMatchObject({ id: hiddenId, canVote: false, eligibleCount: 2, results: null });
  });
  it("prevents parent voting, foreign votes/options, forged identities and child administration", async () => {
    await expect(api.voteFamilyPoll(parent, hiddenId, "yes")).rejects.toMatchObject({ code: "children_only" });
    await expect(api.voteFamilyPoll(outsider, hiddenId, "yes")).rejects.toMatchObject({ status: 404 });
    await expect(api.voteFamilyPoll(child, hiddenId, "elsewhere")).rejects.toMatchObject({ code: "invalid_option" });
    await expect(api.voteFamilyPoll({ id: outsider.id, familyName }, hiddenId, "yes")).rejects.toMatchObject({ status: 403 });
    await expect(api.closeFamilyPoll(child, hiddenId)).rejects.toMatchObject({ code: "parents_only" });
    await expect(api.deleteFamilyPoll(child, hiddenId)).rejects.toMatchObject({ code: "parents_only" });
  });
  it("stores exactly one vote across concurrent retries and changes it without leaking results", async () => {
    await Promise.all([api.voteFamilyPoll(child, hiddenId, "yes"), api.voteFamilyPoll(child, hiddenId, "yes")]);
    await api.voteFamilyPoll(child, hiddenId, "no");
    const rows = await db.select().from(schema.familyPollVotes).where(eq(schema.familyPollVotes.pollId, hiddenId));
    expect(rows).toHaveLength(1);
    expect(rows[0].optionId).toBe("no");
    expect((await api.listFamilyPolls(child))[0]).toMatchObject({ ownOptionId: "no", results: null });
    expect((await api.listFamilyPolls(parent))[0]).toMatchObject({ ownOptionId: null, results: null });
  });
  it("serializes competing close and vote, then freezes and reveals final results", async () => {
    const outcomes = await Promise.allSettled([api.closeFamilyPoll(parent, hiddenId), api.voteFamilyPoll(child, hiddenId, "yes")]);
    expect(outcomes[0].status).toBe("fulfilled");
    const view = (await api.listFamilyPolls(parent))[0];
    expect(view.closedAt).toBeTruthy();
    expect(view.results?.totalVotes).toBe(1);
    expect(view.canVote).toBe(false);
    await expect(api.voteFamilyPoll(child, hiddenId, "yes")).rejects.toMatchObject({ status: 409 });
    await api.closeFamilyPoll(parent, hiddenId);
    expect((await api.listFamilyPolls(parent))[0].closedAt).toBe(view.closedAt);
  });
  it("allows parents to vote in a custom poll with immediate results", async () => {
    const { id } = await api.createFamilyPoll(parent, {
      question: "Wohin?", kind: "custom", options: ["Zoo", "Kino"],
      resultsVisibility: "immediate", parentsParticipate: true,
    });
    const view = (await api.listFamilyPolls(parent)).find(p => p.id === id)!;
    expect(view.eligibleCount).toBe(3);
    await api.voteFamilyPoll(parent, id, view.options[0].id);
    await api.voteFamilyPoll(child, id, view.options[1].id);
    expect((await api.listFamilyPolls(child)).find(p => p.id === id)?.results)
      .toEqual({ totalVotes: 2, counts: { [view.options[0].id]: 1, [view.options[1].id]: 1 } });
    expect((await api.listFamilyPolls(child)).find(p => p.id === id)?.closedAt).toBeNull();
    await api.voteFamilyPoll(secondChild, id, view.options[1].id);
    expect((await api.listFamilyPolls(parent)).find(p => p.id === id)).toMatchObject({
      canVote: false, closedAt: expect.any(String), results: { totalVotes: 3 },
    });
    await api.deleteFamilyPoll(parent, id);
    expect(await db.select().from(schema.familyPollVotes).where(eq(schema.familyPollVotes.pollId, id))).toEqual([]);
  });
  it("automatically closes and reveals hidden results after concurrent final child votes without waiting for parents", async () => {
    const { id } = await api.createFamilyPoll(parent, {
      question: "Alle fertig?", kind: "yes_no", resultsVisibility: "after_close", parentsParticipate: false,
    });
    await Promise.all([api.voteFamilyPoll(child, id, "yes"), api.voteFamilyPoll(secondChild, id, "no")]);
    for (const member of [parent, child, secondChild]) {
      expect((await api.listFamilyPolls(member)).find(p => p.id === id)).toMatchObject({
        closedAt: expect.any(String), canVote: false, eligibleCount: 2,
        results: { totalVotes: 2, counts: { yes: 1, no: 1 } },
      });
    }
    await expect(api.voteFamilyPoll(child, id, "no")).rejects.toMatchObject({ code: "poll_closed" });
  });
  it("does not wait for paused children and closes after a single eligible child's vote", async () => {
    await db.update(schema.familyMembers).set({ isPaused: true }).where(eq(schema.familyMembers.id, secondChild.id));
    try {
      const { id } = await api.createFamilyPoll(parent, {
        question: "Nur aktive Kinder?", kind: "yes_no", resultsVisibility: "after_close", parentsParticipate: false,
      });
      await api.voteFamilyPoll(child, id, "yes");
      expect((await api.listFamilyPolls(parent)).find(p => p.id === id)).toMatchObject({
        closedAt: expect.any(String), canVote: false, eligibleCount: 1,
        results: { totalVotes: 1, counts: { yes: 1, no: 0 } },
      });
    } finally {
      await db.update(schema.familyMembers).set({ isPaused: false }).where(eq(schema.familyMembers.id, secondChild.id));
    }
  });
  it("blocks paused members and enforces subscription access without deleting votes", async () => {
    await db.update(schema.familyMembers).set({ isPaused: true }).where(eq(schema.familyMembers.id, child.id));
    await expect(api.listFamilyPolls(child)).rejects.toMatchObject({ code: "member_inactive" });
    await db.update(schema.familyMembers).set({ isPaused: false }).where(eq(schema.familyMembers.id, child.id));
    await db.update(schema.families).set({ subscriptionTier: "free" }).where(eq(schema.families.familyName, familyName));
    await expect(api.listFamilyPolls(parent)).rejects.toMatchObject({ code: "family_subscription_required" });
    await db.update(schema.families).set({ subscriptionTier: "family_hero" }).where(eq(schema.families.familyName, familyName));
    expect((await api.listFamilyPolls(child))[0].ownOptionId).toBeTruthy();
  });
  it("clears polls and votes with factory reset, without affecting another family", async () => {
    const input = { question: "Bleibt?", kind: "yes_no" as const, resultsVisibility: "immediate" as const, parentsParticipate: true };
    const otherPoll = await api.createFamilyPoll(outsider, input);
    const { storage } = await import("./storage");
    await storage.resetFamilyToFactory(familyName);
    expect(await api.listFamilyPolls(parent)).toEqual([]);
    expect(await db.select().from(schema.familyPollVotes).where(eq(schema.familyPollVotes.pollId, hiddenId))).toEqual([]);
    expect((await api.listFamilyPolls(outsider))[0].id).toBe(otherPoll.id);
  }, 30000);
  it("cascades poll data on family deletion", async () => {
    const { id } = await api.createFamilyPoll(outsider, {
      question: "Löschen?", kind: "yes_no", resultsVisibility: "immediate", parentsParticipate: true,
    });
    await api.voteFamilyPoll(outsider, id, "yes");
    const { storage } = await import("./storage");
    await storage.deleteFamily(otherFamily);
    expect(await db.select().from(schema.familyPolls).where(eq(schema.familyPolls.id, id))).toEqual([]);
    expect(await db.select().from(schema.familyPollVotes).where(eq(schema.familyPollVotes.pollId, id))).toEqual([]);
  }, 30000);
});
