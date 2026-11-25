import { useFokus } from "@/hooks/use-fokus";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { isLegacyWinner, useLegacyFinaleStatus } from "@/hooks/useLegacyFinale";
import "./legacy-finale.css";

export const LEGACY_WINNER_MEDAL_URL = "/brand/legacy-winner-medal.webp";

interface WinnerAvatarProps {
  /** The real family member id the avatar represents. Never match by name or image. */
  memberId: string | number | null | undefined;
  children: ReactNode;
  className?: string;
}

/**
 * Wraps a circular avatar without clipping it. The medal is a separate layer
 * positioned bottom-center, roughly 38% of the avatar height, peeking past the edge.
 */
export function WinnerAvatar({ memberId, children, className }: WinnerAvatarProps) {
  const { data } = useLegacyFinaleStatus();
  const { t } = useTranslation();
  const { active: fokus } = useFokus();
  const winner = !fokus && isLegacyWinner(data, memberId);
  return (
    <span
      className={cn("lc-winner-avatar", className)}
      data-legacy-winner={winner ? "true" : undefined}
      data-testid={winner ? `winner-avatar-${memberId}` : undefined}
    >
      {children}
      {winner && (
        <img
          src={LEGACY_WINNER_MEDAL_URL}
          alt={t("legacyFinale.medalAlt")}
          title={t("legacyFinale.medalAlt")}
          className="lc-winner-medal"
          draggable={false}
          data-testid={`img-legacy-medal-${memberId}`}
        />
      )}
    </span>
  );
}
