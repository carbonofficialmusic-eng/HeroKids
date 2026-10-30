import { describe, expect, it } from "vitest";
import { InsufficientRewardSharingPointsError } from "./rewardSharingError";

describe("insufficient sharing balance", () => {
  it("describes the participant's deficit without pretending the server is offline", () => {
    const error = new InsufficientRewardSharingPointsError("Testkind", 100, 25);
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe("INSUFFICIENT_SHARING_POINTS");
    expect(error.requiredPoints).toBe(100);
    expect(error.availablePoints).toBe(25);
    expect(error.message).toContain("Testkind");
    expect(error.message).toContain("nicht genügend Punkte");
    expect(error.message).toContain("benötigt 100, verfügbar 25");
    expect(error.message).toContain("keine Punkte abgebucht");
    expect(error.message).not.toContain("Server");
  });
});
