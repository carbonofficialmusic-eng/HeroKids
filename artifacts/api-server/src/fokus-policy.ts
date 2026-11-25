/** A cancelled subscription may retain its tier until its actual expiry.
 * Use the authoritative tier, not cancellation status or trial availability.
 */
export function canEnableFokus(tier: string | null | undefined): boolean {
  return tier === "family_hero";
}

export function fokusUpdateError(
  role: string,
  tier: string | null | undefined,
  enabled: boolean,
): "PARENT_REQUIRED" | "FAMILY_PRO_REQUIRED" | null {
  if (role !== "parent") return "PARENT_REQUIRED";
  return enabled && !canEnableFokus(tier) ? "FAMILY_PRO_REQUIRED" : null;
}
