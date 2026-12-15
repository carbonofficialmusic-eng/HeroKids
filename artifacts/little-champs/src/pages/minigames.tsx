import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Gamepad2,
  HelpCircle,
  Lock,
  Play,
  Sparkles,
  Star,
} from "lucide-react";
import type { Family, FamilyMember } from "@shared/schema";
import { useFokus } from "@/hooks/use-fokus";
import { useMinigamesVisibility } from "@/hooks/useMinigamesFeature";
import { getAvatarUrl } from "@/lib/skins";
import {
  MINIGAMES_CATALOG,
  getMinigameRevealStars,
  getNextLockedMinigame,
  getUnlockedMinigames,
  isMinigameRevealed,
  isMinigameUnlocked,
  markMinigamesSeen,
  recordRecentlyPlayedMinigame,
  type MinigameId,
} from "@/lib/minigames-config";
import { MINIGAME_ICONS } from "@/components/minigames/minigame-icons";
import { GameBackground } from "@/components/minigames/GameBackground";
import {
  MINIGAME_ACCENT_TOKENS,
  MINIGAME_SURFACES,
  getWorldBackdropUrl,
} from "@/components/minigames/minigame-theme";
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

export default function MinigamesPage() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const reducedMotion = useReducedMotion();
  const { active: fokusActive } = useFokus();
  const [activeGame, setActiveGame] = useState<MinigameId | null>(null);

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
  const unlockedCount = getUnlockedMinigames(MINIGAMES_CATALOG, starsFound).length;
  const nextLocked = getNextLockedMinigame(MINIGAMES_CATALOG, starsFound);
  const unlockPct = Math.round((unlockedCount / totalCount) * 100);

  useEffect(() => {
    if (!flagsLoading && !familyLoading && !visible) {
      setLocation(member?.role === "parent" ? "/dashboard" : "/kid-dashboard");
    }
  }, [flagsLoading, familyLoading, visible, member?.role, setLocation]);

  useEffect(() => {
    if (visible && member?.id) {
      markMinigamesSeen(member.id, unlockedCount);
    }
  }, [visible, member?.id, unlockedCount]);

  if (flagsLoading || memberLoading || familyLoading || !visible) {
    return (
      <GameBackground>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#00C9E8]" />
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

  const backdropUrl = getWorldBackdropUrl();

  return (
    <GameBackground>
      <div className="max-w-lg lg:max-w-2xl mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        {/* Top Bar: Back + Gold Star Pill */}
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <motion.button
            type="button"
            whileTap={reducedMotion ? undefined : { scale: 0.94 }}
            onClick={() => setLocation(member?.role === "parent" ? "/dashboard" : "/kid-dashboard")}
            data-testid="button-minigames-hub-back"
            className={`inline-flex items-center gap-1.5 min-h-[42px] rounded-full px-3.5 py-2 text-xs font-bold cursor-pointer transition-colors ${MINIGAME_SURFACES.secondaryBtn}`}
          >
            <ArrowLeft className="h-4 w-4" />
            {t("minigames.backToBoard", "Zurück")}
          </motion.button>

          <div className="inline-flex items-center gap-1.5 min-h-[42px] rounded-full bg-gradient-to-r from-[#FFC947]/25 to-[#F59E0B]/20 border border-[#FFC947]/65 px-3.5 py-1.5 shadow-[0_2px_12px_-4px_rgba(255,201,71,0.45)]">
            <Star className="h-4 w-4 fill-[#FFC947] text-[#F59E0B]" />
            <span
              className="text-sm font-bold text-amber-900 dark:text-[#FFE28A] tabular-nums"
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {t("minigames.starsCount", { count: starsFound, defaultValue: `${starsFound} Sterne` })}
            </span>
          </div>
        </div>

        {/* Compact Atmospheric Adventure Header */}
        <div
          className={`relative overflow-hidden rounded-3xl border p-4 mb-4 ${MINIGAME_SURFACES.card}`}
        >
          {/* Subtle World Backdrop Slice */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20 dark:opacity-30 bg-cover bg-center"
            style={{
              backgroundImage: `url(${backdropUrl})`,
              maskImage: "linear-gradient(to left, rgba(0,0,0,0.85) 0%, transparent 78%)",
              WebkitMaskImage: "linear-gradient(to left, rgba(0,0,0,0.85) 0%, transparent 78%)",
            }}
          />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="h-7 w-7 rounded-xl bg-gradient-to-br from-[#00C9E8] to-[#00A8C8] flex items-center justify-center text-white shadow-xs shrink-0">
                  <Gamepad2 className="h-4 w-4" />
                </span>
                <h1
                  className={`text-xl sm:text-2xl font-bold leading-tight truncate ${MINIGAME_SURFACES.heading}`}
                  style={{ fontFamily: "Fredoka, sans-serif" }}
                >
                  {t("minigames.hubTitle", "Deine Minispiele")}
                </h1>
              </div>

              <p className="text-xs sm:text-sm font-bold text-[#008BA3] dark:text-[#00D9CD] mt-0.5">
                {t("minigames.hubTagline", "Spiele, rätsle und trainiere dein Köpfchen!")}
              </p>
              <p className={`text-[11px] font-medium mt-0.5 leading-snug ${MINIGAME_SURFACES.subtext}`}>
                {t(
                  "minigames.hubHint",
                  "Schalte mit deinen Sternen neue Spiele frei. Deine Sterne bleiben erhalten.",
                )}
              </p>
            </div>

            {heroAvatarUrl && (
              <div className="relative shrink-0 hidden xs:block sm:block">
                <Sparkles className="h-3.5 w-3.5 text-[#FFC947] absolute -top-1 -left-1" />
                <img
                  src={heroAvatarUrl}
                  alt=""
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-contain bg-white/60 dark:bg-[#0B192B]/60 border border-[#CFE0EE] dark:border-[#344D63] p-1 shadow-sm"
                />
              </div>
            )}
          </div>

          {/* Compact Dynamic Unlock Progress Bar */}
          <div className="relative z-10 mt-3 pt-2.5 border-t border-[#D7E6F3] dark:border-[#344D63]/70 flex items-center gap-3">
            <span className={`text-[11px] font-bold whitespace-nowrap ${MINIGAME_SURFACES.heading}`}>
              {t("minigames.hubProgress", {
                unlocked: unlockedCount,
                total: totalCount,
                defaultValue: `${unlockedCount} von ${totalCount} Spielen freigeschaltet`,
              })}
            </span>
            <div className="flex-1 h-2 rounded-full bg-[#D7E6F3] dark:bg-[#0B192B] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#00C9E8] via-[#00D9CD] to-[#24DBA0] transition-all duration-300"
                style={{ width: `${unlockPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Compact High-Craft Game Cards (3-4 visible at once on mobile) */}
        <div className="space-y-2.5">
          {MINIGAMES_CATALOG.map((game, index) => {
            const Icon = MINIGAME_ICONS[game.id];
            const accent = MINIGAME_ACCENT_TOKENS[game.accentColor];
            const isRevealed = isMinigameRevealed(game.order, starsFound);
            const revealStars = getMinigameRevealStars(game.order);
            const isOpen = isRevealed && isMinigameUnlocked(starsFound, game.unlockStars);
            const isNextLocked = nextLocked?.game.id === game.id;

            // Unrevealed Mystery "?" Card (preserves 3-tier reveal: 1-3, 4-6 at 7★, 7-10 at 16★)
            if (!isRevealed) {
              const revealPct = Math.min(100, Math.round((starsFound / Math.max(1, revealStars)) * 100));
              return (
                <motion.div
                  key={game.id}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index, 6) * 0.03 }}
                  data-testid={`minigame-card-mystery-${game.id}`}
                  className="rounded-2xl border border-dashed border-[#B7CEE2] dark:border-[#344D63]/80 bg-white/55 dark:bg-[#132334]/70 px-3.5 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 bg-gradient-to-br from-[#DCE9F5] to-[#C6DAEC] dark:from-[#1D3248] dark:to-[#132334] text-[#526A82] dark:text-[#FFC947]/80 border border-[#C6DAEC] dark:border-[#344D63]">
                      <HelpCircle className="h-6 w-6" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#526A82] dark:text-[#A7B8CB]">
                          {t("minigames.mysteryBadge", "Geheimes Spiel")}
                        </span>
                      </div>
                      <h2
                        className="text-base font-bold text-[#526A82] dark:text-[#A7B8CB] leading-tight"
                        style={{ fontFamily: "Fredoka, sans-serif" }}
                      >
                        ???
                      </h2>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-[#D7E6F3] dark:bg-[#0B192B] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#FFC947]/70 transition-all"
                            style={{ width: `${revealPct}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-bold text-[#526A82] dark:text-[#A7B8CB] whitespace-nowrap tabular-nums">
                          {t("minigames.revealAtStars", {
                            stars: revealStars,
                            defaultValue: `Aufdecken ab ${revealStars} ⭐`,
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            }

            // Unlocked Game Card -> Entire card is clickable!
            if (isOpen) {
              return (
                <motion.button
                  key={game.id}
                  type="button"
                  onClick={() => handleOpenGame(game.id)}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index, 6) * 0.03 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.985 }}
                  data-testid={`minigame-card-${game.id}`}
                  className={`w-full text-left rounded-2xl border px-3.5 py-3 cursor-pointer transition-all hover:border-[#00C9E8]/70 dark:hover:border-[#00C9E8]/60 ${MINIGAME_SURFACES.card}`}
                >
                  <div className="flex items-center gap-3">
                    {/* Colorful 3D-feel Game Icon */}
                    <div
                      className={`h-12 w-12 rounded-2xl bg-gradient-to-br ${accent.iconBg} text-white flex items-center justify-center shrink-0 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.4)]`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>

                    {/* Title, Category, Short Description, Unlocked Status */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-[10px] font-bold uppercase tracking-wide ${MINIGAME_SURFACES.subtext}`}>
                          {t(game.badgeKey, game.defaultBadge)}
                        </span>
                        <span className="text-[#94ABC0] dark:text-[#4B6680]">•</span>
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 dark:text-[#24DBA0]">
                          <CheckCircle2 className="h-3 w-3" />
                          {t("minigames.unlockedStatus", "Freigeschaltet")}
                        </span>
                      </div>

                      <h2
                        className={`text-base sm:text-lg font-bold leading-tight truncate mt-0.5 ${MINIGAME_SURFACES.heading}`}
                        style={{ fontFamily: "Fredoka, sans-serif" }}
                      >
                        {t(game.titleKey, game.defaultTitle)}
                      </h2>
                      <p className={`text-xs font-medium line-clamp-1 mt-0.5 ${MINIGAME_SURFACES.subtext}`}>
                        {t(game.subtitleKey, game.defaultSubtitle)}
                      </p>
                    </div>

                    {/* Play Indicator */}
                    <div
                      data-testid={`button-play-minigame-${game.id}`}
                      className="h-9 w-9 rounded-full bg-[#00C9E8]/12 dark:bg-[#00C9E8]/18 border border-[#00C9E8]/35 flex items-center justify-center text-[#008BA3] dark:text-[#00C9E8] shrink-0"
                    >
                      <Play className="h-4 w-4 fill-current ml-0.5" />
                    </div>
                  </div>
                </motion.button>
              );
            }

            // Revealed but Locked Game Card
            const progressPct = Math.min(100, Math.round((starsFound / game.unlockStars) * 100));
            return (
              <motion.div
                key={game.id}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index, 6) * 0.03 }}
                data-testid={`minigame-card-${game.id}`}
                className="rounded-2xl border border-[#CFE0EE]/80 dark:border-[#2C4257] bg-white/65 dark:bg-[#132233]/85 px-3.5 py-3 opacity-85"
              >
                <div className="flex items-center gap-3">
                  {/* Recognizable dimmed icon with small lock badge */}
                  <div className="relative shrink-0">
                    <div
                      className={`h-12 w-12 rounded-2xl bg-gradient-to-br ${accent.iconBg} text-white flex items-center justify-center opacity-55`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-[#0E2238] dark:bg-[#081522] border border-[#344D63] flex items-center justify-center text-[#FFC947]">
                      <Lock className="h-2.5 w-2.5" />
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <span className={`text-[10px] font-bold uppercase tracking-wide ${MINIGAME_SURFACES.subtext}`}>
                      {t(game.badgeKey, game.defaultBadge)}
                    </span>
                    <h2
                      className={`text-base font-bold leading-tight truncate ${MINIGAME_SURFACES.heading}`}
                      style={{ fontFamily: "Fredoka, sans-serif" }}
                    >
                      {t(game.titleKey, game.defaultTitle)}
                    </h2>
                    <p className={`text-xs font-medium line-clamp-1 mt-0.5 ${MINIGAME_SURFACES.subtext}`}>
                      {isNextLocked && nextLocked
                        ? t("minigames.starsMissingHint", {
                            count: nextLocked.starsRemaining,
                            defaultValue: `Noch ${nextLocked.starsRemaining} ⭐ bis zur Freischaltung`,
                          })
                        : t(game.subtitleKey, game.defaultSubtitle)}
                    </p>

                    {isNextLocked && (
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#D7E6F3] dark:bg-[#0B192B] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#FFC947] to-[#F59E0B] transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Gold Star Requirement Pill */}
                  <div className="inline-flex items-center gap-1 rounded-full bg-[#FFC947]/15 border border-[#FFC947]/45 px-2.5 py-1 text-[11px] font-extrabold text-amber-800 dark:text-[#FFC947] shrink-0 tabular-nums">
                    <Star className="h-3 w-3 fill-[#FFC947] text-[#F59E0B]" />
                    <span>{game.unlockStars}</span>
                    <ChevronRight className="h-3 w-3 opacity-50 hidden" />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </GameBackground>
  );
}
