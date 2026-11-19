import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import type { FamilyMember } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { getAvatarUrl } from "@/lib/skins";
import {
  shouldShowIntro,
  shouldShowWinnerCelebration,
  useAcknowledgeLegacyWin,
  useLegacyFinaleStatus,
  useOverlayBusy,
} from "@/hooks/useLegacyFinale";
import { LegacyWinnerCelebration } from "./legacy-winner-celebration";
import { LegacyFinaleIntro } from "./legacy-finale-intro";

/** App-level host: queues the personal celebration and the one-time intro choice. */
export function LegacyFinaleHost() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { data: status, liveMemberId, fresh } = useLegacyFinaleStatus();
  const { data: member } = useQuery<FamilyMember>({ queryKey: ["/api/family-members/current"], enabled: !!user });
  const { data: members } = useQuery<FamilyMember[]>({ queryKey: ["/api/family-members"], enabled: !!member });
  const busy = useOverlayBusy();
  const ack = useAcknowledgeLegacyWin();
  const [ackError, setAckError] = useState<string | null>(null);
  const [openEventId, setOpenEventId] = useState<string | null>(null);
  const [introOpen, setIntroOpen] = useState(false);
  const [introDismissed, setIntroDismissed] = useState(false);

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
  const introEligible = !introDismissed && !openEventId && !wantsWinner &&
    shouldShowIntro(status, { liveMemberId, fresh, starterComplete, tourComplete, overlayBusy: busy });
  useEffect(() => {
    if (introEligible) setIntroOpen(true);
  }, [introEligible]);
  useEffect(() => {
    if (introOpen && (!status?.decisionPending || !status.canManage || !profileMatches)) setIntroOpen(false);
  }, [introOpen, status?.decisionPending, status?.canManage, profileMatches]);
  useEffect(() => { setIntroDismissed(false); setIntroOpen(false); }, [member?.id]);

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
      {introOpen && (
        <LegacyFinaleIntro
          open
          onLater={() => { setIntroOpen(false); setIntroDismissed(true); }}
          onDone={() => { setIntroOpen(false); setIntroDismissed(true); }}
        />
      )}
    </>
  );
}
