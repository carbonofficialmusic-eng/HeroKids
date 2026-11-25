import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Opt-in. All writes are isolated to this synthetic household.
describe.skipIf(process.env.RUN_FOKUS_DB_TESTS !== "1")("Fokus data preservation", () => {
  const familyName = `Fokus QA ${randomUUID()}`;
  let db: typeof import("./db").db;
  let pool: typeof import("./db").pool;
  let tables: typeof import("@workspace/db");
  let storage: typeof import("./storage").storage;
  let eq: typeof import("drizzle-orm").eq;

  beforeAll(async () => {
    ({ db, pool } = await import("./db"));
    tables = await import("@workspace/db");
    ({ eq } = await import("drizzle-orm"));
    ({ storage } = await import("./storage"));
    await (await import("./fokus-migration")).ensureFokusSetting();
    await db.insert(tables.families).values({
      familyName, joinCode: randomUUID().slice(0, 6), subscriptionTier: "family_hero",
      weeklyPrize: "Group outing", skinCardCost: 70,
    });
    await db.insert(tables.familyMembers).values({
      familyName, displayName: "Fokus QA Member", role: "child",
      totalEarned: 520, totalPoints: 180, activeSkinId: "qa-preserved-skin",
      discoveredSkinIds: ["qa-preserved-skin"], starsFound: 4,
    });
  }, 30000);

  afterAll(async () => {
    try {
      if (db && tables && eq) await db.delete(tables.families).where(eq(tables.families.familyName, familyName));
    } finally {
      await pool?.end();
    }
  });

  it("defaults OFF and preserves family and full member records across both directions", async () => {
    const before = (await storage.getFamily(familyName))!;
    expect(before.fokusEnabled).toBe(false);
    const members = await storage.getFamilyMembersByFamily(familyName);
    for (const fokusEnabled of [true, false, true, false]) {
      expect(await storage.updateFamilySettings(familyName, { fokusEnabled })).toBe(true);
      const after = (await storage.getFamily(familyName))!;
      expect(after.fokusEnabled).toBe(fokusEnabled);
      const { updatedAt: _old, fokusEnabled: _oldFlag, ...originalData } = before;
      const { updatedAt: _new, fokusEnabled: _newFlag, ...currentData } = after;
      expect(currentData).toEqual(originalData);
      expect(await storage.getFamilyMembersByFamily(familyName)).toEqual(members);
    }
  });

  it("keeps an explicitly enabled preference on startup and actual tier changes", async () => {
    await storage.updateFamilySettings(familyName, { fokusEnabled: true });
    await (await import("./fokus-migration")).ensureFokusSetting();
    expect((await storage.getFamily(familyName))?.fokusEnabled).toBe(true);
    await db.update(tables.families).set({ subscriptionTier: "free" }).where(eq(tables.families.familyName, familyName));
    expect((await storage.getFamily(familyName))?.fokusEnabled).toBe(true);
    expect(await storage.updateFamilySettings(familyName, { fokusEnabled: true })).toBe(false);
    expect(await storage.updateFamilySettings(familyName, { fokusEnabled: false })).toBe(true);
  });

  it("atomically rejects enabling in a lower tier but always permits disabling", async () => {
    for (const tier of ["free", "family", "family_plus"] as const) {
      await db.update(tables.families).set({ subscriptionTier: tier }).where(eq(tables.families.familyName, familyName));
      expect(await storage.updateFamilySettings(familyName, { fokusEnabled: true })).toBe(false);
      expect((await storage.getFamily(familyName))?.fokusEnabled).toBe(false);
      expect(await storage.updateFamilySettings(familyName, { fokusEnabled: false })).toBe(true);
    }
  });
});
