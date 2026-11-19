/** Pure state helpers for the combined first-run wizard (family, packages, finale). */

export const WIZARD_STEPS = ["family", "packages", "finale"] as const;
export type WizardStep = (typeof WIZARD_STEPS)[number];

export interface WizardProgress {
  step: WizardStep;
  done: boolean;
}

export interface WizardScope {
  familyName?: string | null;
  userId?: string | number | null;
  memberId?: string | number | null;
}

/** Scoped per family + login + profile. Old global flags (herokids_seen_*) are intentionally ignored. */
export function wizardStorageKey(scope: WizardScope): string | null {
  if (!scope.familyName || scope.userId == null || scope.memberId == null) return null;
  return `lc_onboarding_wizard:v1:${encodeURIComponent(scope.familyName)}:${scope.userId}:${scope.memberId}`;
}

export function parseProgress(raw: string | null | undefined): WizardProgress | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    if (!v || !WIZARD_STEPS.includes(v.step)) return null;
    return { step: v.step, done: v.done === true };
  } catch {
    return null;
  }
}

export function readProgress(key: string | null, storage: Pick<Storage, "getItem"> | undefined = safeStorage()): WizardProgress | null {
  if (!key || !storage) return null;
  try { return parseProgress(storage.getItem(key)); } catch { return null; }
}

/** Never throws: denied storage just means progress is kept in memory only. */
export function writeProgress(key: string | null, p: WizardProgress, storage: Pick<Storage, "setItem"> | undefined = safeStorage()): boolean {
  if (!key || !storage) return false;
  try { storage.setItem(key, JSON.stringify(p)); return true; } catch { return false; }
}

function safeStorage(): Storage | undefined {
  try { return typeof window === "undefined" ? undefined : window.localStorage; } catch { return undefined; }
}

export function nextStep(step: WizardStep): WizardStep | null {
  const i = WIZARD_STEPS.indexOf(step);
  return i < WIZARD_STEPS.length - 1 ? WIZARD_STEPS[i + 1] : null;
}
export function prevStep(step: WizardStep): WizardStep | null {
  const i = WIZARD_STEPS.indexOf(step);
  return i > 0 ? WIZARD_STEPS[i - 1] : null;
}

export interface WizardEligibility {
  decisionPending: boolean | undefined;
  canManage: boolean | undefined;
  fresh: boolean;
  profileMatches: boolean;
  isParent: boolean;
  starterComplete: boolean;
  tourComplete: boolean;
  overlayBusy: boolean;
  winnerPending: boolean;
  dismissed: boolean;
  storedDone: boolean;
}

/**
 * New-family signal is the authoritative server flag `decisionPending`:
 * existing families (already decided) never get the wizard.
 */
export function shouldOpenWizard(e: WizardEligibility): boolean {
  if (!e.decisionPending || !e.canManage || !e.fresh || !e.profileMatches || !e.isParent) return false;
  if (e.dismissed || e.storedDone || e.winnerPending) return false;
  return e.starterComplete && e.tourComplete && !e.overlayBusy;
}

/** Paid or trialing families never see buy buttons (no parallel subscriptions). */
export function isPaidTier(tier: string | null | undefined): boolean {
  return !!tier && tier !== "free";
}

/** Paid tier OR a running in-app trial (server keeps tier "free" during trials). Expired trials do not count. */
export function hasActiveFamilyAccess(
  family: { subscriptionTier?: string | null; trialEndsAt?: string | null } | null | undefined,
  now: number = Date.now(),
): boolean {
  if (!family) return false;
  if (isPaidTier(family.subscriptionTier)) return true;
  if (!family.trialEndsAt) return false;
  const end = Date.parse(family.trialEndsAt);
  return Number.isFinite(end) && end > now;
}
