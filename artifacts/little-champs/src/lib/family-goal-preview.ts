export const FAMILY_GOAL_PREVIEW_LIMIT = 3;

/** Preserve API order and count only goals that actually belong on the board. */
export function familyGoalPreview<T extends { isActive: boolean }>(goals: readonly T[]) {
  const active = goals.filter(goal => goal.isActive);
  return {
    visible: active.slice(0, FAMILY_GOAL_PREVIEW_LIMIT),
    hasMore: active.length > FAMILY_GOAL_PREVIEW_LIMIT,
  };
}
