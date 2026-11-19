import { describe, expect, it } from "vitest";
import { LEGACY_SKIN_ORDER, MIXED_SKIN_ORDER } from "./shared/skin-config";
import { canAwardLegacyFinale, hasCompleteLegacyCollection } from "./legacy-finale-policy";
import { isAllowedTvApiRequest } from "./tvRouteAccess";

describe("Legacy finale eligibility", () => {
  const valid = {
    enabled: true, alreadyWon: false, eligible: true, excluded: false,
    before: LEGACY_SKIN_ORDER.slice(0, 11), after: [...LEGACY_SKIN_ORDER],
    legacyAwarded: LEGACY_SKIN_ORDER[11], validFoundStars: 48,
  };
  it("requires the twelve distinct canonical Legacy IDs, not skins/counters", () => {
    expect(hasCompleteLegacyCollection(LEGACY_SKIN_ORDER)).toBe(true);
    expect(hasCompleteLegacyCollection(MIXED_SKIN_ORDER.slice(0, 12))).toBe(false);
    expect(hasCompleteLegacyCollection(Array(12).fill(LEGACY_SKIN_ORDER[0]))).toBe(false);
    expect(hasCompleteLegacyCollection(LEGACY_SKIN_ORDER.slice(0, 11))).toBe(false);
    expect(hasCompleteLegacyCollection(null)).toBe(false);
  });
  it("accepts only a newly completed, confirmed regular unlock", () => {
    expect(canAwardLegacyFinale(valid)).toBe(true);
  });
  it.each([
    { enabled: false }, { alreadyWon: true }, { eligible: false }, { excluded: true },
    { before: LEGACY_SKIN_ORDER }, { after: LEGACY_SKIN_ORDER.slice(0, 11) },
    { legacyAwarded: null }, { legacyAwarded: MIXED_SKIN_ORDER[0] },
    { validFoundStars: 47 }, { validFoundStars: 49 },
  ])("does not award for an invalid transition: %j", invalid => {
    expect(canAwardLegacyFinale({ ...valid, ...invalid })).toBe(false);
  });
  it("allows TV to read the family medal but not configure or acknowledge", () => {
    expect(isAllowedTvApiRequest("GET", "/api/legacy-finale")).toBe(true);
    expect(isAllowedTvApiRequest("PUT", "/api/legacy-finale")).toBe(false);
    expect(isAllowedTvApiRequest("POST", "/api/legacy-finale/ack")).toBe(false);
  });
});
