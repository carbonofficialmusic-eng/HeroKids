import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import type { FamilyMember } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { getAvatarUrl } from "@/lib/skins";
import {
  shouldShowWinnerCelebration,
  useAcknowledgeLegacyWin,
  useLegacyFinaleStatus,
  useOverlayBusy,
} from "@/hooks/useLegacyFinale";
import { LegacyWinnerCelebration } from "./legacy-winner-celebration";
import { OnboardingWizard, type WizardFamily } from "@/components/onboarding-wizard/onboarding-wizard";
import { readProgress, shouldOpenWizard, wizardStorageKey, writeProgress, type WizardProgress, type WizardStep } from "@/lib/onboarding-wizard";

/** App-level host: queues the personal celebration and the one combined first-run wizard (family, packages, finale). */
export function LegacyFinaleHost() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { data: status, liveMemberId, fresh } = useLegacyFinaleStatus();
  const { data: member } = useQuery<FamilyMember>({
    queryKey: ["/api/family-members/current"],
    enabled: !!user && !!liveMemberId,
    refetchOnMount: false,
  });
  const { data: members } = useQuery<FamilyMember[]>({ queryKey: ["/api/family-members"], enabled: !!member });
  const busy = useOverlayBusy();
  const ack = useAcknowledgeLegacyWin();
  const [ackError, setAckError] = useState<string | null>(null);
  const [openEventId, setOpenEventId] = useState<string | null>(null);
  const [introOpen, setIntroOpen] = useState(false);
  const [introDismissed, setIntroDismissed] = useState(false);
  const [wizardBusy, setWizardBusy] = useState(false);
  const { data: family } = useQuery<WizardFamily>({ queryKey: ["/api/families/current"], enabled: !!member && member.role === "parent" });
  // Family data must belong to the current profile before anything is shown or bought.
  const familyMatches = !!family?.familyName && !!member?.familyName && family.familyName === member.familyName;
  const storageKey = familyMatches ? wizardStorageKey({ familyName: member?.familyName, userId: user?.id, memberId: member?.id }) : null;
  // Scope the wizard was opened for; a different scope never renders the old draft.
  const [openScope, setOpenScope] = useState<string | null>(null);
  // Progress is scoped per family + login + profile; storage errors fall back to memory.
  const [progress, setProgress] = useState<{ key: string | null; value: WizardProgress }>({ key: null, value: { step: "family", done: false } });
  if (progress.key !== storageKey) {
    setProgress({ key: storageKey, value: readProgress(storageKey) ?? { step: "family", done: false } });
  }
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const persist = useCallback((value: WizardProgress) => {
    const key = progressRef.current.key;
    setProgress({ key, value });
    writeProgress(key, value);
  }, []);

  // Opening needs a fresh, online, same-profile status; once open, a later failed poll must not close it.
  const winnerAllowed = shouldShowWinnerCelebration(status);
  const canOpenWinner = shouldShowWinnerCelebration(status, { liveMemberId, fresh });
  const profileMatches = !!liveMemberId && String(status?.currentMemberId) === liveMemberId;
  const wantsWinner = winnerAllowed && profileMatches;
  const eventId = status?.winner?.eventId ?? null;

  // Latch open only once the screen is quiet; close at once if acked elsewhere or profile changed.
  useEffect(() => {
    if (!wantsWinner || !eventId) {
      setOpenEventId(null);
      setAckError(null);
      return;
    }
    if (openEventId !== eventId && canOpenWinner && !busy && !introOpen) setOpenEventId(eventId);
  }, [wantsWinner, canOpenWinner, eventId, busy, openEventId, introOpen]);

  const starterComplete = !!member && (!member.startSkinOptions || !!member.startCompletedAt);
  const tourComplete = !!user?.onboardingCompletedAt;
  const introEligible = !!storageKey && progress.key === storageKey && shouldOpenWizard({
    decisionPending: status?.decisionPending,
    canManage: status?.canManage,
    fresh,
    profileMatches,
    isParent: member?.role === "parent",
    starterComplete,
    tourComplete,
    overlayBusy: busy,
    winnerPending: !!openEventId || (wantsWinner && canOpenWinner),
    dismissed: introDismissed,
    storedDone: progress.value.done,
  });
  useEffect(() => {
    if (introEligible) { setIntroOpen(true); setOpenScope(storageKey); }
  }, [introEligible, storageKey]);
  // Once open, the wizard survives refetches (trial/subscription/status polls);
  // only a profile switch or lost management rights close it — never mid-transaction.
  useEffect(() => {
    if (!introOpen || wizardBusy) return;
    if (!profileMatches || status?.canManage === false) setIntroOpen(false);
  }, [introOpen, wizardBusy, profileMatches, status?.canManage]);
  useEffect(() => { setIntroDismissed(false); setIntroOpen(false); setWizardBusy(false); setOpenScope(null); }, [member?.id, user?.id, member?.familyName]);

  const winner = status?.winner;
  const winnerMember = winner ? members?.find((m) => String(m.id) === String(winner.memberId)) : undefined;
  const avatarUrl = winnerMember
    ? getAvatarUrl(winnerMember.activeSkinId, winnerMember.avatarUrl, winnerMember.useCustomAvatar, winnerMember.updatedAt)
    : null;

  const acknowledge = () => {
    if (!winner || ack.isPending) return;
    setAckError(null);
    ack.mutate(winner.eventId, {
      onSuccess: () => {
        setOpenEventId(null);
        navigate(member?.role === "child" ? "/kid-dashboard" : "/dashboard");
      },
      onError: () => setAckError(t("legacyFinale.winner.ackError")),
    });
  };

  return (
    <>
      {winner && openEventId === winner.eventId && wantsWinner && (
        <LegacyWinnerCelebration
          open
          winner={winner}
          avatarUrl={avatarUrl}
          pending={ack.isPending}
          error={ackError}
          onAcknowledge={acknowledge}
        />
      )}
      {introOpen && !!storageKey && openScope === storageKey && progress.key === storageKey && (
        <OnboardingWizard
          key={storageKey}
          open
          step={progress.value.step}
          family={family}
          decisionPending={!!status?.decisionPending}
          onStepChange={(step: WizardStep) => persist({ step, done: false })}
          onBusyChange={setWizardBusy}
          onLater={() => { setIntroOpen(false); setIntroDismissed(true); setWizardBusy(false); }}
          onFinished={() => {
            persist({ step: "finale", done: true });
            setIntroOpen(false);
            setIntroDismissed(true);
            setWizardBusy(false);
            navigate("/dashboard", { replace: true });
          }}
        />
      )}
    </>
  );
}
