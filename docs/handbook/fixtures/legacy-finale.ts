// Documentation-only fixtures. No accounts, credentials or database access.
export const LEGACY_PRIZE_MAX = 140;
export const normalizePrize = (value: string) => value.trim().slice(0, 140);
export const isExistingCompleteConflict = () => false;
export const winner = {
  eventId: "handbook-example",
  memberId: "example-mila",
  displayName: "Mila",
  wonAt: "2026-11-19T10:00:00Z",
  prize: "Ein Tag im Freizeitpark",
  acknowledgedAt: null,
};
export function useLegacyFinaleStatus() {
  return {
    data: {
      enabled: true,
      prize: winner.prize,
      canManage: true,
      winner: location.hash === "#result" || location.hash === "#medal" ? winner : null,
      skinAccessLimited: false,
    },
    isLoading: false,
    isError: false,
    refetch() {},
  };
}
export const useUpdateLegacyFinale = () => ({ isPending: false, mutate() {} });
export const isLegacyWinner = (status: ReturnType<typeof useLegacyFinaleStatus>["data"], memberId: string) =>
  status.winner?.memberId === memberId;
