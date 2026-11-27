import { useEffect, useRef, useState } from "react";
import { useTextInputEvents } from "@/hooks/use-text-input-events";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, Check, Copy, Footprints, Loader2, QrCode, ShieldCheck, Smartphone, Trophy, UserPlus, Users, X } from "lucide-react";
import {
  LEGACY_PRIZE_MAX,
  isExistingCompleteConflict,
  useUpdateLegacyFinale,
} from "@/hooks/useLegacyFinale";
import { useFamilyPackagePurchase } from "@/hooks/useFamilyPackagePurchase";
import { WIZARD_STEPS, hasActiveFamilyAccess, nextStep, prevStep, type WizardStep } from "@/lib/onboarding-wizard";
import "../legacy-finale/legacy-finale.css";
import "./onboarding-wizard.css";

export interface WizardFamily {
  familyName?: string;
  joinCode?: string;
  subscriptionTier?: string;
  trialStartedAt?: string | null;
  trialEndsAt?: string | null;
}

interface Props {
  open: boolean;
  step: WizardStep;
  family: WizardFamily | undefined;
  /** Server still waits for the finale choice; false = already answered elsewhere. */
  decisionPending: boolean;
  onStepChange: (step: WizardStep) => void;
  onLater: () => void;
  onFinished: () => void;
  /** Reports purchase / save activity so the host never closes mid-transaction. */
  onBusyChange?: (busy: boolean) => void;
}

export function OnboardingWizard({ open, step, family, decisionPending, onStepChange, onLater, onFinished, onBusyChange }: Props) {
  const { t } = useTranslation();
  const index = WIZARD_STEPS.indexOf(step);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [choice, setChoice] = useState<"with" | "without" | null>(null);
  const [prize, setPrize] = useState("");
  const prizeInputEvents = useTextInputEvents<HTMLTextAreaElement>(event => setPrize(event.currentTarget.value));
  const [conflictNames, setConflictNames] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const update = useUpdateLegacyFinale();
  const mountedRef = useRef(true);
  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false; }; }, []);
  const purchase = useFamilyPackagePurchase({
    active: open && step === "packages" && !hasActiveFamilyAccess(family),
    familyName: family?.familyName,
    onCompleted: () => onStepChange("finale"),
  });
  const paid = hasActiveFamilyAccess(family);
  const busy = purchase.processing || update.isPending;
  const busyRef = useRef(onBusyChange);
  busyRef.current = onBusyChange;
  useEffect(() => { busyRef.current?.(busy); }, [busy]);

  // Move focus to the new step heading and scroll to top on every step change.
  useEffect(() => {
    if (!open) return;
    bodyRef.current?.scrollTo?.({ top: 0 });
    const id = window.setTimeout(() => headingRef.current?.focus(), 40);
    return () => window.clearTimeout(id);
  }, [step, open]);

  const copyCode = () => {
    if (!family?.joinCode) return;
    navigator.clipboard?.writeText(family.joinCode).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }).catch(() => undefined);
  };

  const finish = (confirmExisting?: boolean) => {
    if (!decisionPending) { onFinished(); return; }
    if (!choice) return;
    setError(null);
    update.mutate(
      { enabled: choice === "with", prize: choice === "with" ? prize : "", confirmExisting },
      {
        onSuccess: () => { if (mountedRef.current) onFinished(); },
        onError: (err) => {
          if (!mountedRef.current) return;
          if (isExistingCompleteConflict(err)) { setConflictNames(err.data?.completedMemberNames ?? []); return; }
          setError(t("legacyFinale.saveError"));
        },
      },
    );
  };

  const goNext = () => { const n = nextStep(step); if (n) onStepChange(n); };
  const goBack = () => { const p = prevStep(step); if (p) onStepChange(p); };
  const requestClose = () => { if (!busy) onLater(); };

  const familyFeatures = t("paywall.familyHighlights", { returnObjects: true }) as unknown;
  const freeFeatures = t("paywall.freeHighlights", { returnObjects: true }) as unknown;
  const list = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);

  const choiceButton = (value: "with" | "without", Icon: typeof Trophy) => (
    <button
      type="button"
      role="radio"
      aria-checked={choice === value}
      className="lc-finale-choice"
      onClick={() => { setChoice(value); setConflictNames(null); }}
      data-testid={`button-wizard-finale-${value}`}
    >
      <Icon className="h-6 w-6 shrink-0 mt-0.5 lc-wiz-gold" aria-hidden="true" />
      <span>
        <h3>{t(`legacyFinale.intro.${value}Title`)}</h3>
        <p>{t(`legacyFinale.intro.${value}Desc`)}</p>
      </span>
    </button>
  );

  const titleKey = step === "family" ? "memberOnboarding.title" : step === "packages" ? (paid ? "onboardingWizard.paidTitle" : "paywall.title") : "legacyFinale.intro.title";

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => { if (!o) requestClose(); }}>
      <DialogPrimitive.Portal>
        <div data-legacy-finale="wizard">
          <DialogPrimitive.Overlay className="lc-finale-overlay" />
          <div className="lc-finale-shell">
            <DialogPrimitive.Content
              className="lc-finale-card lc-wiz-card"
              data-testid="dialog-onboarding-wizard"
              onPointerDownOutside={(e) => e.preventDefault()}
              onInteractOutside={(e) => e.preventDefault()}
              onEscapeKeyDown={(e) => { if (busy) e.preventDefault(); }}
              onOpenAutoFocus={(e) => { e.preventDefault(); headingRef.current?.focus(); }}
            >
              <div className="lc-wiz-top">
                <div className="lc-wiz-steps" aria-hidden="true">
                  {WIZARD_STEPS.map((s, i) => (
                    <i key={s} data-state={i < index ? "done" : i === index ? "current" : "todo"} />
                  ))}
                </div>
                <span className="lc-finale-kicker" data-testid="text-wizard-step">
                  {t("onboardingWizard.stepOf", { current: index + 1, total: WIZARD_STEPS.length })}
                </span>
                <button type="button" className="lc-wiz-close" onClick={requestClose} disabled={busy}
                  aria-label={t("onboardingWizard.later")} data-testid="button-wizard-close">
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div ref={bodyRef} className="lc-wiz-body" key={step}>
                <DialogPrimitive.Title asChild>
                  <h2 ref={headingRef} tabIndex={-1} className="lc-finale-title lc-wiz-title">{t(titleKey)}</h2>
                </DialogPrimitive.Title>

                {step === "family" && (
                  <>
                    <DialogPrimitive.Description className="lc-finale-body">{t("memberOnboarding.subtitle")}</DialogPrimitive.Description>
                    <ul className="lc-wiz-list">
                      <li className="lc-wiz-row" data-testid="card-wizard-family-code">
                        <span className="lc-wiz-icon"><QrCode className="h-5 w-5" aria-hidden="true" /></span>
                        <span className="min-w-0 flex-1">
                          <strong>{t("memberOnboarding.option1Title")}</strong>
                          <small>{t("memberOnboarding.option1Desc")}</small>
                          {family?.joinCode && (
                            <span className="lc-wiz-code">
                              <code data-testid="text-wizard-join-code">{family.joinCode}</code>
                              <button type="button" onClick={copyCode} aria-label={t("memberOnboarding.copyCode")} data-testid="button-wizard-copy-code">
                                {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                              </button>
                            </span>
                          )}
                        </span>
                      </li>
                      <li className="lc-wiz-row">
                        <span className="lc-wiz-icon"><Smartphone className="h-5 w-5" aria-hidden="true" /></span>
                        <span><strong>{t("memberOnboarding.option2Title")}</strong><small>{t("memberOnboarding.option2Desc")}</small></span>
                      </li>
                      <li className="lc-wiz-row">
                        <span className="lc-wiz-icon"><UserPlus className="h-5 w-5" aria-hidden="true" /></span>
                        <span><strong>{t("memberOnboarding.option3Title")}</strong><small>{t("memberOnboarding.option3Desc")}</small></span>
                      </li>
                    </ul>
                  </>
                )}

                {step === "packages" && paid && (
                  <>
                    <DialogPrimitive.Description className="lc-finale-body">{t("onboardingWizard.paidBody")}</DialogPrimitive.Description>
                    <div className="lc-finale-prize" data-testid="status-wizard-paid">
                      <span className="lc-finale-prize-icon"><ShieldCheck className="h-6 w-6" aria-hidden="true" /></span>
                      <span className="lc-finale-prize-text">{t("paywall.familyTitle")}</span>
                    </div>
                  </>
                )}

                {step === "packages" && !paid && (
                  <>
                    <DialogPrimitive.Description className="lc-finale-body">{t("paywall.subtitle")}</DialogPrimitive.Description>
                    <div className="lc-wiz-cycle" role="radiogroup" aria-label={t("pricing.billingYearly")}>
                      {(["monthly", "yearly"] as const).map((c) => (
                        <button key={c} type="button" role="radio" aria-checked={purchase.billingCycle === c}
                          onClick={() => purchase.setBillingCycle(c)} disabled={purchase.processing}
                          data-testid={`button-wizard-billing-${c}`}>
                          {t(c === "monthly" ? "pricing.billingMonthly" : "pricing.billingYearly")}
                          {c === "yearly" && <em>{t("pricing.yearlyDiscount")}</em>}
                        </button>
                      ))}
                    </div>
                    <div className="lc-wiz-plans">
                      <section className="lc-wiz-plan" data-testid="card-wizard-free">
                        <header><Users className="h-4 w-4" aria-hidden="true" /> {t("paywall.freeTitle")}</header>
                        <div className="lc-wiz-price">€0</div>
                        <ul>{list(freeFeatures).map((f, i) => <li key={i}><Check className="h-3.5 w-3.5" aria-hidden="true" />{f}</li>)}</ul>
                      </section>
                      <section className="lc-wiz-plan lc-wiz-plan-family" data-testid="card-wizard-family">
                        <header><Trophy className="h-4 w-4" aria-hidden="true" /> {t("paywall.familyTitle")}</header>
                        <div className="lc-wiz-price">{purchase.displayPrice}<small>/{purchase.billingCycle === "monthly" ? t("pricing.perMonth") : t("pricing.perYear")}</small></div>
                        <ul>{list(familyFeatures).map((f, i) => <li key={i}><Check className="h-3.5 w-3.5" aria-hidden="true" />{f}</li>)}</ul>
                      </section>
                    </div>
                    <div className="lc-wiz-buy">
                      <button type="button" className="lc-wiz-secondary" onClick={purchase.upgrade}
                        disabled={purchase.processing || purchase.rcLoading} data-testid="button-wizard-upgrade">
                        {purchase.processing || purchase.rcLoading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" aria-label={t("pricing.processing")} /> : t("paywall.upgradeFamily")}
                      </button>
                      {!family?.trialStartedAt && (
                        <button type="button" className="lc-wiz-secondary" onClick={purchase.startTrial}
                          disabled={purchase.processing} data-testid="button-wizard-start-trial">
                          {t("paywall.startTrial")}
                        </button>
                      )}
                    </div>
                  </>
                )}

                {step === "finale" && !decisionPending && (
                  <DialogPrimitive.Description className="lc-finale-body">{t("onboardingWizard.finaleDecided")}</DialogPrimitive.Description>
                )}
                {step === "finale" && decisionPending && (
                  <>
                    <DialogPrimitive.Description className="lc-finale-body">{t("legacyFinale.intro.body")}</DialogPrimitive.Description>
                    <div role="radiogroup" aria-label={t("legacyFinale.intro.title")} className="mt-4 space-y-2.5">
                      {choiceButton("with", Trophy)}
                      {choiceButton("without", Footprints)}
                    </div>
                    {choice === "with" && (
                      <div className="mt-4 text-left lc-wiz-reveal">
                        <label htmlFor="wizard-prize" className="text-sm font-bold lc-wiz-gold">{t("legacyFinale.prizeLabel")}</label>
                        <textarea id="wizard-prize" className="lc-finale-textarea mt-1.5" rows={2} maxLength={LEGACY_PRIZE_MAX}
                          value={prize} placeholder={t("legacyFinale.prizePlaceholder")} {...prizeInputEvents}
                          data-testid="input-wizard-prize" />
                        <div className="text-right text-xs lc-wiz-muted">{prize.length}/{LEGACY_PRIZE_MAX}</div>
                      </div>
                    )}
                    {conflictNames && (
                      <div role="alert" className="lc-finale-error lc-wiz-notice">
                        {t("legacyFinale.existingComplete", { names: conflictNames.join(", ") })}
                      </div>
                    )}
                    {error && <div role="alert" className="lc-finale-error">{error}</div>}
                    <p className="lc-finale-foot">{t("legacyFinale.intro.hint")}</p>
                  </>
                )}
              </div>

              <div className="lc-wiz-nav">
                {step === "finale" ? (
                  <button type="button" className="lc-finale-cta" disabled={(decisionPending && !choice) || busy}
                    onClick={() => finish(conflictNames ? true : undefined)} data-testid="button-wizard-finish">
                    {update.isPending ? <Loader2 className="mx-auto h-6 w-6 animate-spin" aria-label={t("pricing.processing")} />
                      : conflictNames ? t("legacyFinale.confirmEnable") : t("onboardingWizard.letsGo")}
                  </button>
                ) : (
                  <button type="button" className="lc-finale-cta" onClick={goNext} disabled={busy}
                    data-testid={step === "packages" && !paid ? "button-wizard-continue-free" : "button-wizard-next"}>
                    <span className="lc-wiz-cta-inner">
                      {step === "packages" && !paid ? t("onboardingWizard.continueFree") : t("onboardingWizard.next")}
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </button>
                )}
                {index > 0 && (
                  <button type="button" className="lc-finale-ghost" onClick={goBack} disabled={busy} data-testid="button-wizard-back">
                    <span className="lc-wiz-cta-inner"><ArrowLeft className="h-4 w-4" aria-hidden="true" />{t("onboardingWizard.back")}</span>
                  </button>
                )}
              </div>
            </DialogPrimitive.Content>
          </div>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
