export const FAMILY_GOAL_PREVIEW_LIMIT = 3;

/** Preserve API order and count only goals that actually belong on the board. */
export function familyGoalPreview<T extends { isActive: boolean }>(
  goals: readonly T[],
  view: "list" | "grid" = "list",
) {
  const active = goals.filter(goal => goal.isActive);
  const limit = view === "grid" ? 4 : FAMILY_GOAL_PREVIEW_LIMIT;
  return {
    visible: active.slice(0, limit),
    hasMore: active.length > limit,
  };
}
