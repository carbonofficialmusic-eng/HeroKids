import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Lock,
  Star,
  X,
} from "lucide-react";
import type { Family, FamilyMember } from "@shared/schema";
import { useFokus } from "@/hooks/use-fokus";
import { useMinigamesVisibility } from "@/hooks/useMinigamesFeature";
import { getAvatarUrl } from "@/lib/skins";
import {
  MINIGAMES_CATALOG,
  getMinigameRevealStars,
  getUnlockedMinigames,
  isMinigameRevealed,
  isMinigameUnlocked,
  markMinigamesSeen,
  recordRecentlyPlayedMinigame,
  type MinigameDefinition,
  type MinigameId,
} from "@/lib/minigames-config";
import { GameBackground } from "@/components/minigames/GameBackground";
import { MinigameCoverCard } from "@/components/minigames/MinigameCoverCard";
import { GameWasFehlt } from "@/components/minigames/GameWasFehlt";
import { GameMachDieReiheWeiter } from "@/components/minigames/GameMachDieReiheWeiter";
import { GameGenauGenug } from "@/components/minigames/GameGenauGenug";
import { GameSortierExpress } from "@/components/minigames/GameSortierExpress";
import { GameLeuchtfolge } from "@/components/minigames/GameLeuchtfolge";
import { GameSpiegelbild } from "@/components/minigames/GameSpiegelbild";
import { GameHeldenMemory } from "@/components/minigames/GameHeldenMemory";
import { GameFindeDenFehler } from "@/components/minigames/GameFindeDenFehler";
import { GameWegZumSchatz } from "@/components/minigames/GameWegZumSchatz";
import { GameRingTurm } from "@/components/minigames/GameRingTurm";
import { GameHeldenSudoku } from "@/components/minigames/GameHeldenSudoku";
import { GameZahlenBruecke } from "@/components/minigames/GameZahlenBruecke";

const GAME_COMPONENTS: Record<
  MinigameId,
  React.ComponentType<{ heroAvatarUrl?: string; onBack: () => void }>
> = {
  "was-fehlt": GameWasFehlt,
  "reihe-weiter": GameMachDieReiheWeiter,
  "genau-genug": GameGenauGenug,
  "sortier-express": GameSortierExpress,
  "leuchtfolge": GameLeuchtfolge,
  "spiegelbild": GameSpiegelbild,
  "helden-memory": GameHeldenMemory,
  "finde-den-fehler": GameFindeDenFehler,
  "weg-zum-schatz": GameWegZumSchatz,
  "ring-turm": GameRingTurm,
  "helden-sudoku": GameHeldenSudoku,
  "zahlen-bruecke": GameZahlenBruecke,
};

const GAMES_PER_PAGE = 6;
const CELEBRATED_KEY_PREFIX = "lc_minigames_celebrated_";

function readCelebratedIds(memberId?: string | null): Set<string> | null {
  if (!memberId) return null;
  try {
    const raw = localStorage.getItem(`${CELEBRATED_KEY_PREFIX}${memberId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((x): x is string => typeof x === "string"))
      : null;
  } catch {
    return null;
  }
}

function writeCelebratedIds(memberId: string | null | undefined, ids: Set<string>): void {
  if (!memberId) return;
  try {
    localStorage.setItem(`${CELEBRATED_KEY_PREFIX}${memberId}`, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage errors
  }
}

export default function MinigamesPage() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const reducedMotion = useReducedMotion();
  const { active: fokusActive } = useFokus();

  const [activeGame, setActiveGame] = useState<MinigameId | null>(null);
  const [page, setPage] = useState(0);
  const [pageDirection, setPageDirection] = useState<1 | -1>(1);
  const [lockedModalGame, setLockedModalGame] = useState<MinigameDefinition | null>(null);
  const [newlyUnlockedIds, setNewlyUnlockedIds] = useState<Set<string>>(() => new Set());
  const touchStartX = useRef<number | null>(null);

  const { data: member, isLoading: memberLoading } = useQuery<FamilyMember>({
    queryKey: ["/api/family-members/current"],
  });

  const { data: familyData, isLoading: familyLoading } = useQuery<Family>({
    queryKey: ["/api/families/current"],
  });

  const { visible, isLoading: flagsLoading } = useMinigamesVisibility({
    fokusActive,
    familyMinigamesEnabled: familyData?.minigamesEnabled,
  });

  const starsFound = member?.starsFound ?? 0;
  const totalCount = MINIGAMES_CATALOG.length;
  const unlockedGames = getUnlockedMinigames(MINIGAMES_CATALOG, starsFound);
  const unlockedCount = unlockedGames.length;
  const unlockPct = Math.round((unlockedCount / totalCount) * 100);
  const totalPages = Math.max(1, Math.ceil(totalCount / GAMES_PER_PAGE));

  // Redirect if hidden
  useEffect(() => {
    if (!flagsLoading && !familyLoading && !visible) {
      setLocation(member?.role === "parent" ? "/dashboard" : "/kid-dashboard");
    }
  }, [flagsLoading, familyLoading, visible, member?.role, setLocation]);

  // Mark seen & determine which games should play their one-time unlock animation
  useEffect(() => {
    if (!visible || !member?.id) return;
    markMinigamesSeen(member.id, unlockedCount);

    const stored = readCelebratedIds(member.id);
    if (stored === null) {
      // First visit on this device: treat already-unlocked games as known so we don't blast 12 animations at once
      writeCelebratedIds(member.id, new Set(unlockedGames.map((g) => g.id)));
      setNewlyUnlockedIds(new Set());
      return;
    }

    const fresh = new Set(unlockedGames.filter((g) => !stored.has(g.id)).map((g) => g.id));
    if (fresh.size > 0) {
      setNewlyUnlockedIds(fresh);
    }
  }, [visible, member?.id, unlockedCount]);

  const handleUnlockCelebrated = (gameId: string) => {
    if (!member?.id) return;
    const stored = readCelebratedIds(member.id) ?? new Set<string>();
    stored.add(gameId);
    writeCelebratedIds(member.id, stored);
    setNewlyUnlockedIds((prev) => {
      if (!prev.has(gameId)) return prev;
      const next = new Set(prev);
      next.delete(gameId);
      return next;
    });
  };

  const goToPage = (nextPage: number) => {
    const clamped = Math.max(0, Math.min(totalPages - 1, nextPage));
    if (clamped === page) return;
    setPageDirection(clamped > page ? 1 : -1);
    setPage(clamped);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (delta <= -45 && page < totalPages - 1) {
      goToPage(page + 1);
    } else if (delta >= 45 && page > 0) {
      goToPage(page - 1);
    }
  };

  if (flagsLoading || memberLoading || familyLoading || !visible) {
    return (
      <GameBackground>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#00D9F5]" />
        </div>
      </GameBackground>
    );
  }

  const heroAvatarUrl = member
    ? getAvatarUrl(member.activeSkinId, member.avatarUrl, member.useCustomAvatar, member.updatedAt)
    : undefined;

  const handleOpenGame = (gameId: MinigameId) => {
    recordRecentlyPlayedMinigame(member?.id, gameId);
    setActiveGame(gameId);
  };

  if (activeGame) {
    const ActiveGameComponent = GAME_COMPONENTS[activeGame];
    return (
      <GameBackground>
        <ActiveGameComponent heroAvatarUrl={heroAvatarUrl} onBack={() => setActiveGame(null)} />
      </GameBackground>
    );
  }

  const pageGames = MINIGAMES_CATALOG.slice(
    page * GAMES_PER_PAGE,
    page * GAMES_PER_PAGE + GAMES_PER_PAGE,
  );

  return (
    <GameBackground>
      <div
        className="min-h-screen max-w-3xl lg:max-w-5xl mx-auto px-3.5 sm:px-5 pt-[max(0.85rem,env(safe-area-inset-top))] pb-[max(1.75rem,env(safe-area-inset-bottom))] flex flex-col"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* 1. COMPACT ARCADE HEADER */}
        <header className="space-y-2.5 mb-3">
          {/* Top Row: Back | Centered Title | Gold Stars Pill */}
          <div className="grid grid-cols-[auto_1fr_auto] items-center gap-1.5 sm:gap-2">
            <motion.button
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.94 }}
              onClick={() => setLocation(member?.role === "parent" ? "/dashboard" : "/kid-dashboard")}
              data-testid="button-minigames-hub-back"
              className="inline-flex items-center gap-1 sm:gap-1.5 min-h-[38px] sm:min-h-[40px] rounded-full bg-[#FFFDF9]/90 hover:bg-white border border-white/90 text-[#18324D] shadow-[0_4px_12px_rgba(24,50,77,0.12)] dark:bg-[#0B2944]/85 dark:hover:bg-[#0B2944] dark:border-[#00D9F5]/40 dark:text-white dark:shadow-sm px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-bold backdrop-blur-md cursor-pointer transition-colors"
            >
              <ArrowLeft className="h-4 w-4 text-[#18324D] dark:text-[#00D9F5] shrink-0" />
              <span className="hidden xs:inline sm:inline">{t("minigames.backToBoard", "Zurück")}</span>
            </motion.button>

            <div className="flex items-center justify-center gap-1.5 sm:gap-2 min-w-0">
              <span className="h-7 w-7 sm:h-9 sm:w-9 rounded-full bg-gradient-to-br from-[#00E5D4] to-[#00D9F5] flex items-center justify-center text-[#061B32] shadow-[0_0_16px_rgba(0,217,245,0.45)] shrink-0">
                <Gamepad2 className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
              </span>
              <h1
                className="text-[16px] sm:text-2xl font-bold text-[#18324D] drop-shadow-[0_0_6px_rgba(255,255,255,0.95)] dark:text-white dark:drop-shadow-[0_2px_8px_rgba(6,27,50,0.75)] truncate"
                style={{ fontFamily: "Fredoka, sans-serif" }}
              >
                {t("minigames.hubTitle", "Deine Minispiele")}
              </h1>
            </div>

            <div className="inline-flex items-center gap-1 sm:gap-1.5 min-h-[38px] sm:min-h-[40px] rounded-full bg-[#FFFBF0]/90 border border-[#FFBE24] shadow-[0_4px_14px_rgba(217,154,0,0.16)] dark:bg-[#0B2944]/85 dark:border-[#FFC94A]/75 dark:shadow-[0_2px_14px_-4px_rgba(255,201,74,0.45)] px-2.5 sm:px-3.5 py-1.5 backdrop-blur-md">
              <Star className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-[#FFBE24] text-[#F59E0B] dark:fill-[#FFC94A] dark:text-[#FFC94A] shrink-0" />
              <span
                className="text-xs sm:text-sm font-bold text-[#18324D] dark:text-[#FFE28A] tabular-nums whitespace-nowrap"
                style={{ fontFamily: "Fredoka, sans-serif" }}
              >
                {t("minigames.starsCount", {
                  count: starsFound,
                  defaultValue: `${starsFound} Sterne`,
                })}
              </span>
            </div>
          </div>

          {/* Slim Translucent Unlock Progress Bar */}
          <div className="rounded-full bg-[#FFFDF9]/88 border border-white/90 shadow-[0_5px_16px_rgba(24,50,77,0.10)] dark:bg-[#061B32]/80 dark:border-[#00D9F5]/25 dark:shadow-sm px-3.5 py-2 backdrop-blur-md flex items-center gap-3">
            <span className="text-xs sm:text-sm font-bold text-[#18324D] dark:text-white/95 whitespace-nowrap">
              {t("minigames.hubProgress", {
                unlocked: unlockedCount,
                total: totalCount,
                defaultValue: `${unlockedCount} von ${totalCount} freigeschaltet`,
              })}
            </span>
            <div className="flex-1 h-2.5 rounded-full bg-[#18324D]/10 dark:bg-[#0B2944] overflow-hidden">
              <motion.div
                initial={reducedMotion ? { width: `${unlockPct}%` } : { width: "0%" }}
                animate={{ width: `${unlockPct}%` }}
                transition={{ duration: 0.65, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-[#00D9F5] to-[#00E5D4] shadow-[0_0_12px_rgba(0,229,212,0.55)]"
              />
            </div>
          </div>
        </header>

        {/* 2. CENTERED STAGE: RESPONSIVE ARCADE GRID + PAGINATION */}
        <div className="flex-1 flex flex-col justify-center">
        <div className="relative overflow-hidden py-1">
          <AnimatePresence mode="wait" initial={false} custom={pageDirection}>
            <motion.div
              key={`page-${page}`}
              custom={pageDirection}
              initial={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, x: pageDirection * 36 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: -pageDirection * 36 }
              }
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4"
            >
              {pageGames.map((game, idx) => {
                const unlocked = isMinigameUnlocked(starsFound, game.unlockStars);
                const revealed = isMinigameRevealed(game.order, starsFound);
                const revealStars = getMinigameRevealStars(game.order);

                return (
                  <MinigameCoverCard
                    key={game.id}
                    game={game}
                    indexOnPage={idx}
                    unlocked={unlocked}
                    revealed={revealed}
                    revealStars={revealStars}
                    shouldCelebrateUnlock={newlyUnlockedIds.has(game.id)}
                    onUnlockCelebrated={handleUnlockCelebrated}
                    onSelect={() => {
                      if (unlocked) {
                        handleOpenGame(game.id);
                      } else {
                        setLockedModalGame(game);
                      }
                    }}
                  />
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* 3. CENTERED PAGINATION BAR (< 1 / 2 >) */}
        {totalPages > 1 && (
          <nav
            aria-label="Minispiele Seitennavigation"
            className="mt-5 flex items-center justify-center"
          >
            <div className="inline-flex items-center gap-3 rounded-full bg-[#FFFDF9]/88 border border-white/90 shadow-[0_5px_16px_rgba(24,50,77,0.12)] dark:bg-[#061B32]/80 dark:border-[#00D9F5]/30 dark:shadow-md px-2 py-1.5 backdrop-blur-md">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => goToPage(page - 1)}
                data-testid="button-minigames-page-prev"
                aria-label="Vorherige Seite"
                className="h-9 w-9 rounded-full bg-white hover:bg-[#FFF8EF] border border-[#18324D]/12 text-[#18324D] shadow-sm dark:bg-[#0B2944]/90 dark:hover:bg-[#0B2944] dark:border-[#00D9F5]/45 dark:text-[#00D9F5] flex items-center justify-center cursor-pointer transition-all disabled:opacity-35 disabled:cursor-not-allowed active:scale-95"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <span
                data-testid="text-minigames-page-indicator"
                className="min-w-[48px] text-center text-sm font-bold text-[#18324D] dark:text-white tabular-nums"
                style={{ fontFamily: "Fredoka, sans-serif" }}
              >
                {page + 1} / {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages - 1}
                onClick={() => goToPage(page + 1)}
                data-testid="button-minigames-page-next"
                aria-label="Nächste Seite"
                className="h-9 w-9 rounded-full bg-white hover:bg-[#FFF8EF] border border-[#18324D]/12 text-[#18324D] shadow-sm dark:bg-[#0B2944]/90 dark:hover:bg-[#0B2944] dark:border-[#00D9F5]/45 dark:text-[#00D9F5] flex items-center justify-center cursor-pointer transition-all disabled:opacity-35 disabled:cursor-not-allowed active:scale-95"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </nav>
        )}
        </div>
      </div>

      {/* 4. LOCKED GAME INFO MODAL (keeps star reassurance & game description accessible) */}
      <AnimatePresence>
        {lockedModalGame && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLockedModalGame(null)}
            className="fixed inset-0 z-50 bg-[#061B32]/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 8 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              data-testid="dialog-minigame-locked"
              className="relative w-full max-w-sm rounded-3xl bg-[#0B2944] border border-[#00D9F5]/40 p-5 text-center text-white shadow-[0_24px_60px_rgba(6,27,50,0.85)]"
            >
              <button
                type="button"
                onClick={() => setLockedModalGame(null)}
                aria-label="Schließen"
                className="absolute top-3.5 right-3.5 h-8 w-8 rounded-full bg-[#061B32]/70 border border-white/15 flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto mb-3 h-14 w-14 rounded-2xl bg-[#FFC94A]/18 border border-[#FFC94A]/55 flex items-center justify-center">
                <Lock className="h-7 w-7 text-[#FFC94A]" />
              </div>

              {(() => {
                const isRev = isMinigameRevealed(lockedModalGame.order, starsFound);
                const missingStars = Math.max(1, lockedModalGame.unlockStars - starsFound);
                const revealAt = getMinigameRevealStars(lockedModalGame.order);
                return (
                  <>
                    <h2
                      className="text-xl font-bold text-white mb-1"
                      style={{ fontFamily: "Fredoka, sans-serif" }}
                    >
                      {isRev
                        ? t(lockedModalGame.titleKey, lockedModalGame.defaultTitle)
                        : t("minigames.mysteryBadge", "Geheimes Spiel")}
                    </h2>

                    <p className="text-sm text-white/80 mb-3.5">
                      {isRev
                        ? t(lockedModalGame.subtitleKey, lockedModalGame.defaultSubtitle)
                        : t("minigames.mysterySubtitle", {
                            stars: revealAt,
                            defaultValue: `Wird aufgedeckt, sobald du ${revealAt} ⭐ gefunden hast.`,
                          })}
                    </p>

                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC94A]/20 border border-[#FFC94A]/55 px-3.5 py-1.5 text-sm font-bold text-[#FFE28A] mb-3">
                      <Star className="h-4 w-4 fill-[#FFC94A] text-[#FFC94A]" />
                      {t("minigames.starsMissingHint", {
                        count: missingStars,
                        defaultValue: `Noch ${missingStars} ⭐ bis zur Freischaltung`,
                      })}
                    </div>

                    <p className="text-xs text-[#9CC2DC]">
                      {t(
                        "minigames.hubHint",
                        "Schalte mit deinen Sternen neue Spiele frei. Deine Sterne bleiben erhalten.",
                      )}
                    </p>
                  </>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </GameBackground>
  );
}
