import { describe, expect, it } from "vitest";
import {
  hasActiveFamilyAccess,
  isPaidTier,
  nextStep,
  parseProgress,
  prevStep,
  readProgress,
  shouldOpenWizard,
  wizardStorageKey,
  writeProgress,
  type WizardEligibility,
} from "@/lib/onboarding-wizard";

const base: WizardEligibility = {
  decisionPending: true, canManage: true, fresh: true, profileMatches: true, isParent: true,
  starterComplete: true, tourComplete: true, overlayBusy: false, winnerPending: false, dismissed: false, storedDone: false,
};

describe("onboarding wizard", () => {
  it("scopes storage per family, user and profile", () => {
    const a = wizardStorageKey({ familyName: "Berg", userId: "u1", memberId: 4 });
    expect(a).not.toBe(wizardStorageKey({ familyName: "Lind", userId: "u1", memberId: 4 }));
    expect(a).not.toBe(wizardStorageKey({ familyName: "Berg", userId: "u1", memberId: 5 }));
    expect(wizardStorageKey({ familyName: "Berg", userId: null, memberId: 4 })).toBeNull();
    expect(a).not.toContain("herokids_seen");
  });

  it("only opens for new families (decisionPending) after starter and tour", () => {
    expect(shouldOpenWizard(base)).toBe(true);
    expect(shouldOpenWizard({ ...base, decisionPending: false })).toBe(false);
    expect(shouldOpenWizard({ ...base, tourComplete: false })).toBe(false);
    expect(shouldOpenWizard({ ...base, starterComplete: false })).toBe(false);
    expect(shouldOpenWizard({ ...base, overlayBusy: true })).toBe(false);
    expect(shouldOpenWizard({ ...base, winnerPending: true })).toBe(false);
    expect(shouldOpenWizard({ ...base, fresh: false })).toBe(false);
    expect(shouldOpenWizard({ ...base, profileMatches: false })).toBe(false);
    expect(shouldOpenWizard({ ...base, isParent: false })).toBe(false);
    expect(shouldOpenWizard({ ...base, storedDone: true })).toBe(false);
  });

  it("resumes stored step and survives denied storage", () => {
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    expect(writeProgress("k", { step: "packages", done: false }, store)).toBe(true);
    expect(readProgress("k", store)).toEqual({ step: "packages", done: false });
    const denied = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } };
    expect(writeProgress("k", { step: "finale", done: false }, denied)).toBe(false);
    expect(readProgress("k", denied)).toBeNull();
    expect(parseProgress("{bad")).toBeNull();
    expect(parseProgress(JSON.stringify({ step: "nope" }))).toBeNull();
  });

  it("navigates three steps and treats paid tiers as purchased", () => {
    expect(nextStep("family")).toBe("packages");
    expect(nextStep("finale")).toBeNull();
    expect(prevStep("family")).toBeNull();
    expect(prevStep("finale")).toBe("packages");
    expect(isPaidTier("free")).toBe(false);
    expect(isPaidTier("family")).toBe(true);
    expect(isPaidTier(undefined)).toBe(false);
  });

  it("treats a running in-app trial as active access, but not an expired one", () => {
    const now = Date.parse("2025-03-10T12:00:00Z");
    expect(hasActiveFamilyAccess({ subscriptionTier: "free", trialEndsAt: "2025-03-20T00:00:00Z" }, now)).toBe(true);
    expect(hasActiveFamilyAccess({ subscriptionTier: "free", trialEndsAt: "2025-03-01T00:00:00Z" }, now)).toBe(false);
    expect(hasActiveFamilyAccess({ subscriptionTier: "free", trialEndsAt: null }, now)).toBe(false);
    expect(hasActiveFamilyAccess({ subscriptionTier: "free", trialEndsAt: "garbage" }, now)).toBe(false);
    expect(hasActiveFamilyAccess({ subscriptionTier: "family" }, now)).toBe(true);
    expect(hasActiveFamilyAccess(undefined, now)).toBe(false);
  });
});
