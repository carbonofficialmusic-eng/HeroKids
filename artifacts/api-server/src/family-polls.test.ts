import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import express from "express";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
vi.mock("./db", () => ({ db: {} }));
vi.mock("./websocket", () => ({ broadcastToFamily: vi.fn() }));
import { familyPollInputSchema, familyPollVoteSchema } from "@workspace/legacy-shared/family-polls";
import { registerFamilyPollRoutes, serializePoll } from "./family-polls";
import type { FamilyMember, FamilyPoll } from "@workspace/db";

const parent = { id: "parent", role: "parent" } as FamilyMember;
const child = { id: "child", role: "child" } as FamilyMember;
const members = [parent, child];
const poll = {
  id: "poll", question: "Schwimmen?", kind: "yes_no",
  options: [{ id: "yes", label: "yes" }, { id: "no", label: "no" }],
  resultsVisibility: "after_close", parentsParticipate: false,
  createdAt: new Date(), closedAt: null,
} as FamilyPoll;

describe("family poll input validation", () => {
  const valid = { question: " Wohin? ", kind: "custom", options: [" Zoo ", "Kino"], resultsVisibility: "immediate", parentsParticipate: true };
  it("trims custom questions and options", () => {
    const data = familyPollInputSchema.parse(valid);
    expect(data.question).toBe("Wohin?");
    expect(data.options).toEqual(["Zoo", "Kino"]);
  });
  it.each([
    { question: "  " }, { kind: "other" }, { options: ["Zoo"] },
    { options: ["Zoo", " zoo "] }, { options: ["Zoo", "ＺＯＯ"] },
    { options: ["", "Zoo"] }, { options: undefined },
    { parentsParticipate: "false" }, { memberId: "other" }, { familyName: "other" },
    { closedAt: new Date() }, { resultsVisibility: "hidden" },
  ])("rejects invalid/forged input %j", change => {
    expect(familyPollInputSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });
  it("does not accept client-supplied yes/no answers", () => {
    expect(familyPollInputSchema.safeParse({ ...valid, kind: "yes_no" }).success).toBe(false);
    expect(familyPollInputSchema.safeParse({ ...valid, kind: "yes_no", options: undefined }).success).toBe(true);
  });
  it("does not accept a voter identity in the vote body", () => {
    expect(familyPollVoteSchema.safeParse({ optionId: "yes", memberId: "other" }).success).toBe(false);
  });
});

describe("family poll privacy and participation", () => {
  const votes = [{ memberId: "child", optionId: "yes" }];
  it.each(members)("never exposes hidden tallies to $role, including parents", member => {
    const view = serializePoll(poll, member, members, votes);
    expect(view.results).toBeNull();
    expect(JSON.stringify(view)).not.toMatch(/totalVotes|counts|memberId|createdBy/);
    expect(view.ownOptionId).toBe(member.id === child.id ? "yes" : null);
  });
  it("excludes parents from voting and eligible count when disabled", () => {
    expect(serializePoll(poll, parent, members, votes)).toMatchObject({ canVote: false, eligibleCount: 1 });
    expect(serializePoll(poll, child, members, votes).canVote).toBe(true);
  });
  it("includes parents when enabled without exposing child choices", () => {
    expect(serializePoll({ ...poll, parentsParticipate: true }, parent, members, votes))
      .toMatchObject({ canVote: true, eligibleCount: 2, ownOptionId: null, results: null });
  });
  it("shows live totals only when configured", () => {
    expect(serializePoll({ ...poll, resultsVisibility: "immediate" }, parent, members, votes).results)
      .toEqual({ counts: { yes: 1, no: 0 }, totalVotes: 1 });
  });
  it("shows final results and disallows all votes after closing", () => {
    const closed = { ...poll, closedAt: new Date() };
    for (const member of members) {
      expect(serializePoll(closed, member, members, votes)).toMatchObject({
        canVote: false, results: { counts: { yes: 1, no: 0 }, totalVotes: 1 },
      });
    }
  });
  it("represents ties and no votes without inventing a winner", () => {
    const closed = { ...poll, closedAt: new Date() };
    expect(serializePoll(closed, child, members, []).results).toEqual({ counts: { yes: 0, no: 0 }, totalVotes: 0 });
    expect(serializePoll(closed, child, members, [...votes, { memberId: "parent", optionId: "no" }]).results)
      .toEqual({ counts: { yes: 1, no: 1 }, totalVotes: 2 });
  });
});

describe("family poll session expectation at the HTTP boundary", () => {
  let server: Server, base: string;
  beforeAll(async () => {
    const app = express();
    app.use(express.json());
    registerFamilyPollRoutes(app, (req: any, _res, next) => {
      if (req.headers["x-test-tv"]) req.user = { tvSession: {} };
      next();
    }, async req => req.headers["x-test-unauthenticated"] ? null : { member: parent });
    server = await new Promise<Server>(resolve => {
      const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
    });
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/family-polls`;
  });
  afterAll(async () => { await new Promise<void>(resolve => server.close(() => resolve())); });

  it.each([
    ["GET", "", undefined],
    ["POST", "", {}],
    ["POST", "/poll/vote", { optionId: "yes" }],
    ["POST", "/poll/close", {}],
    ["DELETE", "/poll", undefined],
  ])("rejects stale profile identity for %s %s before any database operation", async (method, path, body) => {
    const response = await fetch(base + path, {
      method: String(method), headers: { "Content-Type": "application/json", "X-Poll-Member-Id": "another-child" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "member_changed" });
  });
  it("requires the expectation header even for reads", async () => {
    const response = await fetch(base);
    expect(response.status).toBe(409);
  });
  it("rejects missing authentication and unsupported TV sessions", async () => {
    for (const [headers, status] of [
      [{ "x-test-unauthenticated": "yes" }, 401],
      [{ "x-test-tv": "yes" }, 403],
    ] as const) {
      expect((await fetch(base, { headers })).status).toBe(status);
    }
  });
  it("rejects voter identity overrides in the body", async () => {
    const response = await fetch(base + "/poll/vote", {
      method: "POST", headers: { "Content-Type": "application/json", "X-Poll-Member-Id": parent.id },
      body: JSON.stringify({ optionId: "yes", memberId: child.id }),
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: "invalid_option" });
  });
});
