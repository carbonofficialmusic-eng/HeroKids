/** Expected business-rule failure, not an unavailable server. */
export class InsufficientRewardSharingPointsError extends Error {
  readonly code = "INSUFFICIENT_SHARING_POINTS";

  constructor(
    readonly memberName: string,
    readonly requiredPoints: number,
    readonly availablePoints: number,
    operation: "join" | "finalize" = "finalize",
  ) {
    super(
      `„${memberName}“ hat nicht genügend Punkte für den Anteil: benötigt ${requiredPoints}, verfügbar ${availablePoints}. ` +
      (operation === "join"
        ? "Der Beitritt wurde nicht durchgeführt. Es wurden keine Punkte abgebucht."
        : "Es wurden keine Punkte abgebucht. Das Teilen bleibt aktiv."),
    );
    this.name = "InsufficientRewardSharingPointsError";
  }
}
