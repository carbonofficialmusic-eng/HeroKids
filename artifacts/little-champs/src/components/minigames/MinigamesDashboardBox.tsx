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
import { MINIGAME_ICONS } from "./minigame-icons";

interface MinigamesWidgetProps {
  memberId?: string | null;
  starsFound: number;
}

export function MinigamesHeaderPill({ memberId, starsFound }: MinigamesWidgetProps) {
  const { t } = useTranslation();
  const unlockedCount = getUnlockedMinigames(MINIGAMES_CATALOG, starsFound).length;
  if (unlockedCount === 0) return null;

  const totalCount = MINIGAMES_CATALOG.length;
  const hasNew = unlockedCount > getSeenUnlockedMinigameCount(memberId);

  return (
    <Link href="/minigames">
      <div
        data-testid="link-minigames-header-pill"
        aria-label={t("minigames.pillLabel", {
          unlocked: unlockedCount,
          total: totalCount,
          defaultValue: `Spiele ${unlockedCount}/${totalCount}`,
        })}
        className="relative flex items-center gap-1 sm:gap-1.5 bg-card/95 text-foreground px-2.5 sm:px-3 py-2 rounded-xl border-2 border-cyan-400/80 shadow-sm cursor-pointer hover:bg-card transition-colors whitespace-nowrap shrink-0"
      >
        <Gamepad2 className="h-5 w-5 text-cyan-600 dark:text-cyan-400 shrink-0" />
        <span className="text-base sm:text-lg font-bold leading-none" style={{ fontFamily: "Fredoka, sans-serif" }}>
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

          {/* Adaptive 3-Slot Preview Row */}
          <div className="mt-3.5 grid grid-cols-3 gap-2">
            {previewSlots.map((game) => {
              const Icon = MINIGAME_ICONS[game.id];
              const isRevealed = isMinigameRevealed(game.order, starsFound);
              const isOpen = isRevealed && isMinigameUnlocked(starsFound, game.unlockStars);
              return (
                <div
                  key={game.id}
                  data-testid={`minigame-preview-slot-${game.id}`}
                  className={`rounded-xl px-2 py-2.5 text-center border ${
                    isOpen
                      ? "bg-muted/40 border-border"
                      : "bg-muted/70 border-dashed border-border/80 opacity-75"
                  }`}
                >
                  <div
                    className={`mx-auto mb-1.5 h-8 w-8 rounded-lg flex items-center justify-center ${
                      isOpen
                        ? `bg-gradient-to-br ${game.gradient} text-white shadow-xs`
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {isOpen ? (
                      <Icon className="h-4 w-4" />
                    ) : isRevealed ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      <HelpCircle className="h-4 w-4" />
                    )}
                  </div>
                  <p className="text-[11px] font-bold text-foreground leading-tight line-clamp-1">
                    {isRevealed ? t(game.titleKey, game.defaultTitle) : "???"}
                  </p>
                  <p className="text-[10px] font-semibold text-muted-foreground mt-0.5">
                    {isOpen
                      ? t("minigames.playable", "Spielbar")
                      : t("minigames.unlockAtStars", {
                          stars: game.unlockStars,
                          defaultValue: `Ab ${game.unlockStars} ⭐`,
                        })}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </Link>
    </div>
  );
}
