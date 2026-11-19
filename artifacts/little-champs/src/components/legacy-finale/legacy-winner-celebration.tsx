import { useEffect, useRef } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useTranslation } from "react-i18next";
import { Crown, Gift, Trophy, Loader2 } from "lucide-react";
import confetti from "canvas-confetti";
import type { LegacyFinaleWinner } from "@/hooks/useLegacyFinale";
import "./legacy-finale.css";

interface Props {
  open: boolean;
  winner: LegacyFinaleWinner;
  avatarUrl?: string | null;
  pending: boolean;
  error: string | null;
  onAcknowledge: () => void;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * One 2.4 s burst from the bottom side edges, aimed upward along the margins.
 * The canvas sits at z-index 200: above the dim overlay, below the dialog card (201),
 * so particles never cover text or intercept clicks. Returns a cancel function.
 */
export function burstOnce(durationMs = 2400): () => void {
  const colors = ["#F6CE73", "#FFE68A", "#F4B62F", "#2BC9C7", "#7FE3E0"];
  const end = Date.now() + durationMs;
  let raf = 0;
  let stopped = false;
  const common = { particleCount: 3, spread: 30, startVelocity: 42, colors, shapes: ["star", "circle"] as confetti.Shape[], zIndex: 200, disableForReducedMotion: true };
  const shoot = () => {
    if (stopped) return;
    confetti({ ...common, angle: 80, origin: { x: 0.02, y: 1 } });
    confetti({ ...common, angle: 100, origin: { x: 0.98, y: 1 } });
    if (Date.now() < end) raf = requestAnimationFrame(shoot);
  };
  shoot();
  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    confetti.reset();
  };
}

export function LegacyWinnerCelebration({ open, winner, avatarUrl, pending, error, onAcknowledge }: Props) {
  const { t } = useTranslation();
  const firedFor = useRef<string | null>(null);
  const firstName = winner.displayName.trim().split(/\s+/)[0] || winner.displayName;
  const prize = winner.prize?.trim();

  useEffect(() => {
    if (!open || firedFor.current === winner.eventId || prefersReducedMotion()) return;
    firedFor.current = winner.eventId;
    let cancel: (() => void) | null = null;
    const timer = window.setTimeout(() => { cancel = burstOnce(); }, 250);
    return () => { window.clearTimeout(timer); cancel?.(); };
  }, [open, winner.eventId]);

  return (
    <DialogPrimitive.Root open={open}>
      <DialogPrimitive.Portal>
        <div data-legacy-finale="winner">
          <DialogPrimitive.Overlay className="lc-finale-overlay" data-testid="overlay-legacy-winner" />
          <div className="lc-finale-shell">
            <DialogPrimitive.Content
              className="lc-finale-card"
              data-testid="dialog-legacy-winner"
              aria-describedby="legacy-winner-desc"
              // Overlay taps never dismiss; Escape is an explicit close = acknowledgement.
              onPointerDownOutside={(e) => e.preventDefault()}
              onInteractOutside={(e) => e.preventDefault()}
              onEscapeKeyDown={(e) => { e.preventDefault(); if (!pending) onAcknowledge(); }}
            >
              <div className="relative">
                <div className="lc-finale-kicker">{t("legacyFinale.winner.kicker")}</div>
                <DialogPrimitive.Title className="lc-finale-title" data-testid="text-legacy-winner-title">
                  {t("legacyFinale.winner.title")}
                </DialogPrimitive.Title>
                <p className="lc-finale-sub" data-testid="text-legacy-winner-name">
                  {t("legacyFinale.winner.greeting", { name: firstName })}
                </p>

                <div className="lc-finale-stage" aria-hidden="true">
                  <div className="lc-finale-halo" />
                  <div className="lc-finale-ring">
                    <div className="lc-finale-avatar">
                      {avatarUrl ? <img src={avatarUrl} alt="" /> : <span>{firstName.charAt(0).toUpperCase()}</span>}
                    </div>
                  </div>
                  <Crown className="lc-finale-crown" />
                  <div className="lc-finale-trophy"><Trophy className="h-6 w-6" /></div>
                </div>

                <div className="lc-finale-progress" data-testid="text-legacy-winner-progress">
                  <strong>12 / 12</strong> {t("legacyFinale.winner.progress")}
                </div>
                <div className="lc-finale-pips" aria-hidden="true">
                  {Array.from({ length: 12 }, (_, i) => <i key={i} />)}
                </div>

                <p id="legacy-winner-desc" className="lc-finale-body">{t("legacyFinale.winner.body")}</p>

                {prize && (
                  <div className="lc-finale-prize" data-testid="card-legacy-winner-prize">
                    <div className="lc-finale-prize-icon" aria-hidden="true"><Gift className="h-6 w-6" /></div>
                    <div className="min-w-0">
                      <div className="lc-finale-prize-label">{t("legacyFinale.winner.prizeLabel")}</div>
                      <div className="lc-finale-prize-text">{prize}</div>
                    </div>
                  </div>
                )}

                {error && <div role="alert" className="lc-finale-error" data-testid="text-legacy-winner-error">{error}</div>}

                <button
                  type="button"
                  autoFocus
                  className="lc-finale-cta"
                  onClick={onAcknowledge}
                  disabled={pending}
                  data-testid="button-legacy-winner-ack"
                >
                  {pending ? <Loader2 className="mx-auto h-6 w-6 animate-spin" aria-label={t("legacyFinale.winner.saving")} /> : t("legacyFinale.winner.cta")}
                </button>
                <p className="lc-finale-foot">{t("legacyFinale.winner.footer")}</p>
              </div>
            </DialogPrimitive.Content>
          </div>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
