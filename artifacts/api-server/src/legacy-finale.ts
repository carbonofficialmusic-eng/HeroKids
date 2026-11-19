import { randomUUID } from "node:crypto";
import type { Express, RequestHandler } from "express";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod/v4";
import { GetLegacyFinaleResponse, ConfigureLegacyFinaleBody, AcknowledgeLegacyFinaleBody } from "@workspace/api-zod";
import { families, familyMembers, legacyFinales, skins, starPlacements, type FamilyMember } from "@workspace/db";
import { canMemberAct } from "@shared/member-selection";
import { canUnlockSkin, calculateAvailableCards, isLegacySkin, LEGACY_SKIN_ORDER, MIXED_SKIN_ORDER, STARS_PER_LEGACY_AVATAR } from "./shared/skin-config";
import { getMaxSkins } from "./shared/tier-config";
import { isStartPending } from "./start-skin-policy";
import { db } from "./db";
import { logger } from "./lib/logger";
import { broadcastToFamily } from "./websocket";
import { canAwardLegacyFinale, hasCompleteLegacyCollection } from "./legacy-finale-policy";
import { resolveTvManagementParent } from "./tvParentManagement";

export class FinaleError extends Error {
  constructor(public status: number, public code: string, public extra: Record<string, unknown> = {}) { super(code); }
}
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Actor = Pick<FamilyMember, "id" | "familyName">;
const inputSchema = z.object({
  enabled: z.boolean(), prize: z.string().trim().max(140),
  confirmExisting: z.boolean().optional(),
}).strict();
const ackSchema = z.object({ eventId: z.string().uuid() }).strict();

/** Family-first order also serializes reset, settings, debug unlock and discovery. */
async function lockedFamily(tx: Tx, actor: Actor) {
  const [family] = await tx.select().from(families).where(eq(families.familyName, actor.familyName)).for("update");
  if (!family) throw new FinaleError(404, "family_not_found");
  const members = await tx.select().from(familyMembers).where(eq(familyMembers.familyName, actor.familyName));
  const member = members.find(item => item.id === actor.id);
  if (!member || !canMemberAct(family, members, member.id)) throw new FinaleError(403, "member_inactive");
  await tx.insert(legacyFinales).values({ familyName: family.familyName }).onConflictDoNothing();
  const [finale] = await tx.select().from(legacyFinales).where(eq(legacyFinales.familyName, family.familyName)).for("update");
  return { family, member, members, finale };
}

export async function readLegacyFinale(actor: Actor, canManage: boolean) {
  const [family] = await db.select().from(families).where(eq(families.familyName, actor.familyName));
  if (!family) throw new FinaleError(404, "family_not_found");
  const members = await db.select().from(familyMembers).where(eq(familyMembers.familyName, actor.familyName));
  if (!canMemberAct(family, members, actor.id)) throw new FinaleError(403, "member_inactive");
  const [state] = await db.select().from(legacyFinales).where(eq(legacyFinales.familyName, actor.familyName));
  return {
    enabled: state?.enabled ?? false, prize: state?.prize ?? "",
    decisionPending: state?.decisionPending ?? false, canManage, currentMemberId: actor.id,
    completedMemberNames: canManage ? members.filter(m => hasCompleteLegacyCollection(m.earnedLegacySkinIds)).map(m => m.displayName) : [],
    skinAccessLimited: getMaxSkins(family.subscriptionTier) < MIXED_SKIN_ORDER.length,
    winner: state?.winnerEventId && state.winnerMemberId && state.wonAt ? {
      eventId: state.winnerEventId, memberId: state.winnerMemberId,
      displayName: state.winnerDisplayName ?? "", wonAt: state.wonAt.toISOString(),
      prize: state.winnerPrize ?? "",
      acknowledgedAt: state.acknowledgedAt?.toISOString() ?? null,
    } : null,
  };
}

export async function configureLegacyFinale(actor: Actor, input: z.infer<typeof inputSchema>) {
  const data = inputSchema.parse(input);
  await db.transaction(async tx => {
    const { member, members, finale } = await lockedFamily(tx, actor);
    if (member.role !== "parent") throw new FinaleError(403, "parents_only");
    const complete = members.filter(m => hasCompleteLegacyCollection(m.earnedLegacySkinIds));
    if (data.enabled && !finale.enabled && !finale.winnerEventId && complete.length && !data.confirmExisting) {
      throw new FinaleError(409, "existing_complete", { completedMemberNames: complete.map(m => m.displayName) });
    }
    const excluded = new Set(finale.excludedMemberIds);
    // No retroactive winners, including completions reached while disabled.
    if (data.enabled && !finale.enabled) for (const member of complete) excluded.add(member.id);
    await tx.update(legacyFinales).set({
      enabled: data.enabled, prize: data.prize, decisionPending: false,
      excludedMemberIds: [...excluded],
    }).where(eq(legacyFinales.familyName, actor.familyName));
  });
}

export async function acknowledgeLegacyFinale(actor: Actor, eventId: string) {
  await db.transaction(async tx => {
    const { finale } = await lockedFamily(tx, actor);
    if (finale.winnerMemberId !== actor.id || finale.winnerEventId !== eventId) throw new FinaleError(403, "not_winner");
    if (!finale.enabled) throw new FinaleError(409, "finale_disabled");
    if (!finale.acknowledgedAt) await tx.update(legacyFinales).set({ acknowledgedAt: new Date() })
      .where(eq(legacyFinales.familyName, actor.familyName));
  });
}

/**
 * The actual card reveal, star claim, Legacy unlock and winner claim commit
 * together. Never run this from approvals, reads, repair or admin grants.
 */
export async function discoverSkinWithFinale(actor: Actor, skinId: string) {
  if (typeof skinId !== "string") throw new FinaleError(400, "invalid_skin");
  return db.transaction(async tx => {
    const { family, members, finale } = await lockedFamily(tx, actor);
    const [member] = await tx.select().from(familyMembers).where(eq(familyMembers.id, actor.id)).for("update");
    if (isStartPending(member)) throw new FinaleError(409, "START_SKIN_REQUIRED");
    const [skin] = await tx.select({ id: skins.id }).from(skins).where(eq(skins.id, skinId));
    if (!skin) throw new FinaleError(404, "skin_not_found");
    if (isLegacySkin(skinId)) throw new FinaleError(403, "legacy_requires_stars");
    const discovered = member.discoveredSkinIds ?? [];
    if (discovered.includes(skinId)) throw new FinaleError(409, "skin_already_discovered");
    const maxSkins = getMaxSkins(family.subscriptionTier);
    if (discovered.length >= maxSkins) throw new FinaleError(403, "SKIN_LIMIT_REACHED", { maxSkins, currentSkins: discovered.length });
    const cost = family.skinCardCost ?? 60;
    if (!canUnlockSkin(skinId, member.totalEarned, discovered.length, cost)) throw new FinaleError(403, "not_enough_points");
    const now = new Date();
    const revealed = [...discovered, skinId];
    const found = await tx.update(starPlacements).set({ found: true, foundAt: now })
      .where(and(eq(starPlacements.memberId, member.id), eq(starPlacements.skinId, skinId), eq(starPlacements.found, false))).returning();
    const placements = await tx.select().from(starPlacements).where(and(
      eq(starPlacements.memberId, member.id), eq(starPlacements.found, true),
    ));
    const stars = new Set(placements.filter(p => revealed.includes(p.skinId) && MIXED_SKIN_ORDER.includes(p.skinId)).map(p => p.skinId)).size;
    // Do not silently repair or reduce an existing profile's progress here.
    // Independently corroborated placements are used only as winner evidence.
    const totalStarsFound = member.starsFound + (found.length ? 1 : 0);
    const before = [...(member.earnedLegacySkinIds ?? [])];
    const earned = [...before];
    let legacySkinAwarded: string | null = null;
    // At most the genuinely newly reached next milestone, never repair missing
    // historical unlocks into a winner during an unrelated reveal.
    const expectedIndex = Math.floor(totalStarsFound / STARS_PER_LEGACY_AVATAR) - 1;
    if (found.length && totalStarsFound % STARS_PER_LEGACY_AVATAR === 0 && expectedIndex >= 0) {
      const next = LEGACY_SKIN_ORDER[expectedIndex];
      if (next && !earned.includes(next)) { earned.push(next); legacySkinAwarded = next; }
    }
    await tx.update(familyMembers).set({
      discoveredSkinIds: revealed, earnedLegacySkinIds: earned, starsFound: totalStarsFound, updatedAt: now,
    }).where(eq(familyMembers.id, member.id));
    let winnerEventId: string | null = null;
    if (canAwardLegacyFinale({
      enabled: finale.enabled, alreadyWon: !!finale.winnerEventId,
      eligible: canMemberAct(family, members, member.id), excluded: finale.excludedMemberIds.includes(member.id),
      before, after: earned, legacyAwarded: legacySkinAwarded, validFoundStars: stars,
    })) {
      winnerEventId = randomUUID();
      await tx.update(legacyFinales).set({
        winnerEventId, winnerMemberId: member.id, winnerDisplayName: member.displayName,
        wonAt: now, winnerPrize: finale.prize, acknowledgedAt: null,
      }).where(and(eq(legacyFinales.familyName, member.familyName), sql`${legacyFinales.winnerEventId} IS NULL`));
    }
    return {
      skinId, availableCards: calculateAvailableCards(member.totalEarned, revealed.length, cost),
      starFound: found.length > 0, totalStarsFound, legacySkinAwarded, winnerEventId,
    };
  });
}

export function registerLegacyFinaleRoutes(
  app: Express, authenticate: RequestHandler,
  resolve: (req: any) => Promise<{ member: FamilyMember; isDeviceSession: boolean } | null>,
) {
  const handler = (action: "get" | "configure" | "ack"): RequestHandler => async (req: any, res) => {
    try {
      const current = await resolve(req);
      if (!current?.member) throw new FinaleError(401, "unauthorized");
      const actor = current.member;
      // Never infer parent rights merely from the currently displayed role.
      const real = current.isDeviceSession ? null : await resolveTvManagementParent(req, async userId => {
        const [member] = await db.select().from(familyMembers).where(eq(familyMembers.userId, userId));
        return member;
      });
      const canManage = !!real && real.id === actor.id && real.role === "parent" && real.familyName === actor.familyName;
      res.setHeader("Cache-Control", "no-store");
      if (action === "configure") {
        if (!canManage) throw new FinaleError(403, "parents_only");
        const body = req.body && typeof req.body.prize === "string"
          ? { ...req.body, prize: req.body.prize.trim() } : req.body;
        const parsed = ConfigureLegacyFinaleBody.safeParse(body);
        if (!parsed.success) throw new FinaleError(400, "invalid_configuration");
        await configureLegacyFinale(actor, inputSchema.parse(parsed.data));
      } else if (action === "ack") {
        if (req.user?.tvSession) throw new FinaleError(403, "unsupported_device");
        const parsed = AcknowledgeLegacyFinaleBody.safeParse(req.body);
        if (!parsed.success) throw new FinaleError(400, "invalid_event");
        if (!ackSchema.safeParse(parsed.data).success) throw new FinaleError(400, "invalid_event");
        await acknowledgeLegacyFinale(actor, parsed.data.eventId);
        broadcastToFamily(actor.familyName, { type: "legacy-finale-changed" });
        res.json({ ok: true }); return;
      }
      if (action === "configure") broadcastToFamily(actor.familyName, { type: "legacy-finale-changed" });
      res.json(GetLegacyFinaleResponse.parse(await readLegacyFinale(actor, canManage)));
    } catch (error) {
      if (error instanceof FinaleError) {
        res.status(error.status).json({ code: error.code, message: error.code, ...error.extra }); return;
      }
      logger.error({ err: error }, "Legacy finale request failed");
      res.status(500).json({ code: "finale_request_failed", message: "finale_request_failed" });
    }
  };
  app.get("/api/legacy-finale", authenticate, handler("get"));
  app.put("/api/legacy-finale", authenticate, handler("configure"));
  app.post("/api/legacy-finale/ack", authenticate, handler("ack"));
}
