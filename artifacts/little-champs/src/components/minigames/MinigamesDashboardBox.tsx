import React from "react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { ChevronRight, Gamepad2, HelpCircle, Lock } from "lucide-react";
import {
  MINIGAMES_CATALOG,
  getDashboardMinigamePreviewSlots,
  getNextLockedMinigame,
  getRecentlyPlayedMinigames,
  getSeenUnlockedMinigameCount,
  getUnlockedMinigames,
  isMinigameRevealed,
  isMinigameUnlocked,
} from "@/lib/minigames-config";

interface MinigamesWidgetProps {
  memberId?: string | null;
  starsFound: number;
  variant?: "parent" | "kid";
}

export function MinigamesHeaderPill({ memberId, starsFound, variant = "parent" }: MinigamesWidgetProps) {
  const { t } = useTranslation();
  const unlockedCount = getUnlockedMinigames(MINIGAMES_CATALOG, starsFound).length;
  if (unlockedCount === 0) return null;

  const totalCount = MINIGAMES_CATALOG.length;
  const hasNew = unlockedCount > getSeenUnlockedMinigameCount(memberId);
  const isKid = variant === "kid";

  return (
    <Link href="/minigames">
      <div
        data-testid="link-minigames-header-pill"
        aria-label={t("minigames.pillLabel", {
          unlocked: unlockedCount,
          total: totalCount,
          defaultValue: `Spiele ${unlockedCount}/${totalCount}`,
        })}
        className={`lc-star-chip lc-star-chip-games relative flex items-center bg-muted/60 rounded-xl border-[1.5px] border-cyan-400/90 cursor-pointer hover-elevate whitespace-nowrap shrink-0 ${
          isKid ? "gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2" : "gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5"
        }`}
      >
        <Gamepad2
          className={`text-cyan-500 dark:text-cyan-400 shrink-0 ${
            isKid ? "h-5 w-5 sm:h-6 sm:w-6" : "h-5 w-5"
          }`}
        />
        <span
          className={`leading-none ${isKid ? "text-base sm:text-xl font-bold" : "text-base font-semibold"}`}
          style={isKid ? { fontFamily: "Fredoka, sans-serif" } : undefined}
        >
          {unlockedCount}/{totalCount}
        </span>
        {hasNew && (
          <span
            data-testid="badge-minigames-new"
            className="absolute -top-2 -right-2 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow"
          >
            {t("minigames.newBadge", "Neu")}
          </span>
        )}
      </div>
    </Link>
  );
}

export function MinigamesDashboardBox({ memberId, starsFound }: MinigamesWidgetProps) {
  const { t } = useTranslation();
  const unlocked = getUnlockedMinigames(MINIGAMES_CATALOG, starsFound);
  const unlockedCount = unlocked.length;
  if (unlockedCount === 0) return null;

  const totalCount = MINIGAMES_CATALOG.length;
  const nextLocked = getNextLockedMinigame(MINIGAMES_CATALOG, starsFound);
  const recentIds = getRecentlyPlayedMinigames(memberId);
  const previewSlots = getDashboardMinigamePreviewSlots(MINIGAMES_CATALOG, starsFound, recentIds);
  const hasNew = unlockedCount > getSeenUnlockedMinigameCount(memberId);

  return (
    <div id="section-minigames" className="space-y-4" data-testid="section-minigames">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-24 w-24 flex items-center justify-center flex-shrink-0 -my-2">
            <img
              src="/nav-icons/minigames.png"
              alt=""
              className="w-full h-full object-contain drop-shadow-sm"
            />
          </div>
          <h2
            className="text-2xl font-bold text-white"
            style={{
              fontFamily: "Fredoka, sans-serif",
              textShadow: "0 2px 4px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.6), 0 0 20px rgba(0,0,0,0.4)",
            }}
          >
            {t("minigames.title", "Minispiele")}
          </h2>
        </div>
      </div>

      <Link href="/minigames" className="block">
        <div
          data-testid="card-minigames-dashboard-box"
          className="rounded-3xl bg-card/95 backdrop-blur-sm border-2 border-cyan-300/80 dark:border-cyan-700/70 p-4 shadow-md hover:shadow-lg transition-shadow cursor-pointer"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 flex items-center justify-center text-white shadow-sm shrink-0">
                <Gamepad2 className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="text-lg font-bold text-foreground leading-tight"
                    style={{ fontFamily: "Fredoka, sans-serif" }}
                  >
                    {unlockedCount === totalCount
                      ? t("minigames.allUnlocked", {
                          count: totalCount,
                          defaultValue: `Alle ${totalCount} Spiele freigeschaltet`,
                        })
                      : t("minigames.unlockedSummary", {
                          unlocked: unlockedCount,
                          total: totalCount,
                          defaultValue: `${unlockedCount} von ${totalCount} Spielen frei`,
                        })}
                  </span>
                  {hasNew && (
                    <span className="rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                      {t("minigames.newBadge", "Neu")}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground font-semibold mt-0.5 truncate">
                  {nextLocked
                    ? t("minigames.nextUnlockHint", {
                        count: nextLocked.starsRemaining,
                        game: t(nextLocked.game.titleKey, nextLocked.game.defaultTitle),
                        defaultValue: `Noch ${nextLocked.starsRemaining} ⭐ bis „${t(nextLocked.game.titleKey, nextLocked.game.defaultTitle)}“`,
                      })
                    : t("minigames.tapToPlay", "Tippe hier zum Spielen – ohne Punkte")}
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-cyan-600 dark:text-cyan-400 shrink-0" />
          </div>

          {/* Adaptive 3-Slot Preview Row with real cover artwork */}
          <div className="mt-3.5 grid grid-cols-3 gap-2 sm:gap-2.5">
            {previewSlots.map((game) => {
              const isRevealed = isMinigameRevealed(game.order, starsFound);
              const isOpen = isRevealed && isMinigameUnlocked(starsFound, game.unlockStars);
              const title = isRevealed ? t(game.titleKey, game.defaultTitle) : "???";
              const subtitle = isOpen
                ? t("minigames.playable", "Spielbar")
                : t("minigames.unlockAtStars", {
                    stars: game.unlockStars,
                    defaultValue: `Ab ${game.unlockStars} ⭐`,
                  });
              return (
                <div
                  key={game.id}
                  data-testid={`minigame-preview-slot-${game.id}`}
                  className={`relative aspect-[4/3] max-h-28 sm:max-h-32 w-full overflow-hidden rounded-xl border transition-transform ${
                    isOpen
                      ? "border-cyan-400/50 shadow-sm"
                      : "border-border/80 bg-slate-900/80"
                  }`}
                >
                  {isRevealed ? (
                    <>
                      <img
                        src={`/minigame-covers/${game.id}.webp`}
                        alt=""
                        loading="lazy"
                        className={`h-full w-full object-cover transition-all ${
                          isOpen
                            ? "saturate-[0.3] brightness-[0.68] contrast-[0.95]"
                            : "grayscale brightness-[0.42] contrast-90 opacity-85"
                        }`}
                      />
                      <div
                        className={`pointer-events-none absolute inset-0 ${
                          isOpen ? "bg-slate-950/20" : "bg-slate-950/35"
                        }`}
                      />
                    </>
                  ) : (
                    <div className="h-full w-full bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center">
                      <div className="h-8 w-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white/75">
                        <HelpCircle className="h-4 w-4" />
                      </div>
                    </div>
                  )}

                  {/* Centered lock indicator for revealed-but-locked previews */}
                  {isRevealed && !isOpen && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-5">
                      <span className="h-7 w-7 sm:h-8 sm:w-8 rounded-full bg-slate-950/75 border border-amber-300/60 flex items-center justify-center text-amber-300 shadow">
                        <Lock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </span>
                    </div>
                  )}

                  {/* Bottom scrim + legible title & status */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/92 via-slate-950/65 to-transparent px-1.5 sm:px-2 pt-5 pb-1.5 text-center">
                    <p
                      className={`text-[11px] sm:text-xs font-bold leading-tight line-clamp-1 drop-shadow-xs ${
                        isOpen ? "text-white" : "text-white/85"
                      }`}
                    >
                      {title}
                    </p>
                    <p
                      className={`text-[10px] font-semibold mt-0.5 leading-tight ${
                        isOpen ? "text-cyan-300" : "text-amber-200/90"
                      }`}
                    >
                      {subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Link>
    </div>
  );
}
