type SharedRewardIdentity = {
  id: string | number;
  memberId: string;
  participants: readonly { memberId: string }[];
};

export function getJoinableRewards<T extends SharedRewardIdentity>(
  rewards: readonly T[],
  memberId: string | undefined,
  dismissedIds: ReadonlySet<string> = new Set(),
) {
  if (!memberId) return [];
  return rewards.filter(reward =>
    reward.memberId !== memberId &&
    !dismissedIds.has(String(reward.id)) &&
    !reward.participants.some(person => person.memberId === memberId)
  );
}
