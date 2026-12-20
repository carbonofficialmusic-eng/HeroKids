const STORAGE_PREFIX = "lc_treasure_seen_v1_";
export const TREASURE_SEEN_EVENT = "lc:treasure-seen";

function storageKey(memberId: string): string {
  return `${STORAGE_PREFIX}${memberId}`;
}

export function getSeenTreasureIds(memberId?: string | null): Set<string> {
  if (!memberId || typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(storageKey(memberId));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.map(String));
    }
  } catch {
    // Ignore corrupted storage entries
  }
  return new Set();
}

export function markTreasureRedemptionsSeen(
  memberId: string | null | undefined,
  redemptionIds: readonly (string | number)[],
): void {
  if (!memberId || typeof window === "undefined") return;
  try {
    const seen = getSeenTreasureIds(memberId);
    let changed = false;
    for (const id of redemptionIds) {
      const key = String(id);
      if (!seen.has(key)) {
        seen.add(key);
        changed = true;
      }
    }
    if (changed || !window.localStorage.getItem(storageKey(memberId))) {
      // Keep bounded to the most recent 200 IDs
      const list = Array.from(seen).slice(-200);
      window.localStorage.setItem(storageKey(memberId), JSON.stringify(list));
      window.dispatchEvent(
        new CustomEvent(TREASURE_SEEN_EVENT, { detail: { memberId } }),
      );
    }
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Counts active (not yet fulfilled) reward redemptions that the member has not
 * yet viewed in Schatztruhe (/my-rewards).
 */
export function countUnseenTreasureRedemptions(
  memberId: string | null | undefined,
  redemptions: readonly { id: string | number; status?: string | null }[],
): number {
  if (!memberId || redemptions.length === 0) return 0;
  const seen = getSeenTreasureIds(memberId);
  let count = 0;
  for (const item of redemptions) {
    if (item.status === "completed") continue;
    if (!seen.has(String(item.id))) {
      count += 1;
    }
  }
  return count;
}
