/**
 * Whether the child game starter (hero choice + backdrop) may be shown.
 * Fokus active or still unresolved: never; stored starter data is untouched,
 * so turning Fokus off restores the pending entry.
 */
export function kidStarterVisible(input: {
  fokusGate: boolean;
  isChild: boolean;
  hasOptions: boolean;
  pending: boolean;
  selecting: boolean;
  heldForThisMember: boolean;
  tourReady: boolean;
  error: boolean;
}) {
  if (input.fokusGate) return { active: false, show: false };
  const active = input.isChild && input.hasOptions && (input.pending || input.selecting);
  return { active, show: active || (input.heldForThisMember && !input.tourReady && !input.error) };
}
