import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import type { FamilyMember } from "@workspace/db";
import { LEGACY_SKIN_ORDER, MIXED_SKIN_ORDER } from "./shared/skin-config";

// Opt-in; every write is confined to this test's synthetic household.
describe.skipIf(process.env.RUN_FINALE_DB_TESTS !== "1")("Legacy finale database lifecycle", () => {
  const familyName = `Finale QA ${randomUUID()}`;
  let db: typeof import("./db").db;
  let pool: typeof import("./db").pool;
  let tables: typeof import("@workspace/db");
  let api: typeof import("./legacy-finale");
  let eq: typeof import("drizzle-orm").eq;
  let parent: FamilyMember, a: FamilyMember, b: FamilyMember;
  const lastCard = MIXED_SKIN_ORDER[47];
  const cards = MIXED_SKIN_ORDER.slice(0, 47);
  beforeAll(async () => {
    ({ db, pool } = await import("./db"));
    tables = await import("@workspace/db");
    api = await import("./legacy-finale");
    ({ eq } = await import("drizzle-orm"));
    await (await import("./legacy-finale-migration")).ensureLegacyFinaleTable();
    await db.insert(tables.families).values({ familyName, joinCode: randomUUID().slice(0, 6), subscriptionTier: "family_hero" });
    [parent, a, b] = await db.insert(tables.familyMembers).values([
      { familyName, displayName: "QA Parent", role: "parent" },
      ...["QA A", "QA B"].map(displayName => ({
        familyName, displayName, role: "child" as const, totalEarned: 100000,
        discoveredSkinIds: [...cards], earnedLegacySkinIds: LEGACY_SKIN_ORDER.slice(0, 11), starsFound: 47,
      })),
    ]).returning();
    for (const m of [a, b]) await db.insert(tables.starPlacements).values(
      MIXED_SKIN_ORDER.slice(0, 48).map((skinId, n) => ({ memberId: m.id, skinId, found: n < 47, foundAt: n < 47 ? new Date() : null })),
    );
  }, 30000);
  afterAll(async () => {
    if (db) await db.delete(tables.families).where(eq(tables.families.familyName, familyName));
    if (pool) await pool.end();
  });
  it("is disabled by default, refuses child administration and does not infer a winner from reads", async () => {
    expect(await api.readLegacyFinale(parent, true)).toMatchObject({ enabled: false, winner: null, decisionPending: false });
    await expect(api.configureLegacyFinale(a, { enabled: true, prize: "" })).rejects.toMatchObject({ status: 403 });
    await api.configureLegacyFinale(parent, { enabled: true, prize: "  A day together  " });
    expect(await api.readLegacyFinale(parent, true)).toMatchObject({ enabled: true, prize: "A day together", winner: null });
  });
  it("serializes two final unlocks into exactly one immutable winner and rejects a repeated reveal", async () => {
    const results = await Promise.all([api.discoverSkinWithFinale(a, lastCard), api.discoverSkinWithFinale(b, lastCard)]);
    expect(results.filter(r => r.winnerEventId)).toHaveLength(1);
    const state = await api.readLegacyFinale(parent, true);
    expect([a.id, b.id]).toContain(state.winner?.memberId);
    expect(state.winner).toMatchObject({ prize: "A day together", acknowledgedAt: null });
    await expect(api.discoverSkinWithFinale(a, lastCard)).rejects.toMatchObject({ code: "skin_already_discovered" });
    await api.configureLegacyFinale(parent, { enabled: false, prize: "Changed after win" });
    expect((await api.readLegacyFinale(parent, true)).winner).toEqual(state.winner);
    await api.configureLegacyFinale(parent, { enabled: true, prize: "" });
    expect((await api.readLegacyFinale(parent, true)).winner).toEqual(state.winner);
  });
  it("allows only the winner to acknowledge; retries do not reopen or alter the event", async () => {
    const state = await api.readLegacyFinale(parent, true);
    const winner = state.winner!;
    const actor = winner.memberId === a.id ? a : b;
    await expect(api.acknowledgeLegacyFinale(parent, winner.eventId)).rejects.toMatchObject({ code: "not_winner" });
    await expect(api.acknowledgeLegacyFinale(actor, randomUUID())).rejects.toMatchObject({ code: "not_winner" });
    await api.acknowledgeLegacyFinale(actor, winner.eventId);
    const acknowledged = (await api.readLegacyFinale(actor, false)).winner;
    expect(acknowledged?.acknowledgedAt).toBeTruthy();
    await api.acknowledgeLegacyFinale(actor, winner.eventId);
    expect((await api.readLegacyFinale(actor, false)).winner).toEqual(acknowledged);
  });
  it("requires explicit activation with existing full collections and never awards them retroactively", async () => {
    await db.delete(tables.legacyFinales).where(eq(tables.legacyFinales.familyName, familyName));
    await expect(api.configureLegacyFinale(parent, { enabled: true, prize: "" })).rejects.toMatchObject({ code: "existing_complete" });
    await api.configureLegacyFinale(parent, { enabled: true, prize: "", confirmExisting: true });
    expect((await api.readLegacyFinale(parent, true)).winner).toBeNull();
    await api.configureLegacyFinale(parent, { enabled: false, prize: "" });
    await api.configureLegacyFinale(parent, { enabled: true, prize: "", confirmExisting: true });
    expect((await api.readLegacyFinale(parent, true)).winner).toBeNull();
    const [row] = await db.select().from(tables.legacyFinales).where(eq(tables.legacyFinales.familyName, familyName));
    expect(row.excludedMemberIds).toEqual(expect.arrayContaining([a.id, b.id]));
  });
  it("enrolls only newly created families in the one-time choice", async () => {
    const newName = `${familyName} new`;
    try {
      const { storage } = await import("./storage");
      await storage.createFamily({ familyName: newName, joinCode: randomUUID().slice(0, 6) });
      const [row] = await db.select().from(tables.legacyFinales).where(eq(tables.legacyFinales.familyName, newName));
      expect(row).toMatchObject({ enabled: false, decisionPending: true, winnerEventId: null });
    } finally {
      await db.delete(tables.families).where(eq(tables.families.familyName, newName));
    }
  });
  it("resets winner and medal together with the family game, not by toggling the mode", async () => {
    const eventId = randomUUID();
    const otherFamily = `Finale reset isolation ${randomUUID()}`;
    const otherEvent = randomUUID();
    await db.insert(tables.families).values({ familyName: otherFamily, joinCode: randomUUID().slice(0, 6) });
    await db.insert(tables.legacyFinales).values({
      familyName: otherFamily, winnerEventId: otherEvent, winnerMemberId: "other-winner",
      winnerDisplayName: "Other winner", wonAt: new Date(), winnerPrize: "Keep this medal",
    });
    try {
    await db.update(tables.legacyFinales).set({
      winnerEventId: eventId, winnerMemberId: a.id, winnerDisplayName: a.displayName,
      wonAt: new Date(), winnerPrize: "Retained until reset", acknowledgedAt: new Date(),
      excludedMemberIds: [b.id],
    }).where(eq(tables.legacyFinales.familyName, familyName));
    const { storage } = await import("./storage");
    await storage.resetFamilyToFactory(familyName);
    const [row] = await db.select().from(tables.legacyFinales).where(eq(tables.legacyFinales.familyName, familyName));
    expect(row).toMatchObject({
      enabled: true, winnerEventId: null, winnerMemberId: null, winnerDisplayName: null,
      wonAt: null, winnerPrize: null, acknowledgedAt: null, excludedMemberIds: [],
    });
    expect((await api.readLegacyFinale(parent, true)).winner).toBeNull();
    const [other] = await db.select().from(tables.legacyFinales).where(eq(tables.legacyFinales.familyName, otherFamily));
    expect(other).toMatchObject({ winnerEventId: otherEvent, winnerMemberId: "other-winner", winnerPrize: "Keep this medal" });
    } finally {
      await db.delete(tables.families).where(eq(tables.families.familyName, otherFamily));
    }
  });
});
