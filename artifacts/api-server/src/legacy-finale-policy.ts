import { LEGACY_SKIN_ORDER, TOTAL_HIDDEN_STARS } from "./shared/skin-config";

export function hasCompleteLegacyCollection(ids: readonly string[] | null | undefined): boolean {
  const unique = new Set(ids ?? []);
  return LEGACY_SKIN_ORDER.every(id => unique.has(id));
}

/** Stored counters alone are not evidence of a regular completion. */
export function canAwardLegacyFinale(input: {
  enabled: boolean; alreadyWon: boolean; eligible: boolean; excluded: boolean;
  before: readonly string[]; after: readonly string[];
  legacyAwarded: string | null; validFoundStars: number;
}): boolean {
  return input.enabled && !input.alreadyWon && input.eligible && !input.excluded
    && !hasCompleteLegacyCollection(input.before)
    && hasCompleteLegacyCollection(input.after)
    && !!input.legacyAwarded && LEGACY_SKIN_ORDER.includes(input.legacyAwarded)
    && input.validFoundStars === TOTAL_HIDDEN_STARS;
}
