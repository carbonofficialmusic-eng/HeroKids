import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, CheckCircle2, Gamepad2, Lock, Star } from "lucide-react";
import type { Family, FamilyMember } from "@shared/schema";
import { useFokus } from "@/hooks/use-fokus";
import { useMinigamesVisibility } from "@/hooks/useMinigamesFeature";
import { getAvatarUrl } from "@/lib/skins";
import {
  MINIGAMES_CATALOG,
  getUnlockedMinigames,
  isMinigameUnlocked,
  markMinigamesSeen,
  recordRecentlyPlayedMinigame,
  type MinigameId,
} from "@/lib/minigames-config";
import { MINIGAME_ICONS } from "@/components/minigames/minigame-icons";
import { GameWasFehlt } from "@/components/minigames/GameWasFehlt";
import { GameMachDieReiheWeiter } from "@/components/minigames/GameMachDieReiheWeiter";
import { GameGenauGenug } from "@/components/minigames/GameGenauGenug";
import { GameSortierExpress } from "@/components/minigames/GameSortierExpress";
import { GameLeuchtfolge } from "@/components/minigames/GameLeuchtfolge";
import { GameSpiegelbild } from "@/components/minigames/GameSpiegelbild";
import { GameSchattenDetektiv } from "@/components/minigames/GameSchattenDetektiv";
import { GameFindeDenFehler } from "@/components/minigames/GameFindeDenFehler";
import { GameWegZumSchatz } from "@/components/minigames/GameWegZumSchatz";
import { GameHeldenWaage } from "@/components/minigames/GameHeldenWaage";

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
  "schatten-detektiv": GameSchattenDetektiv,
  "finde-den-fehler": GameFindeDenFehler,
  "weg-zum-schatz": GameWegZumSchatz,
  "helden-waage": GameHeldenWaage,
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
  const unlockedCount = getUnlockedMinigames(MINIGAMES_CATALOG, starsFound).length;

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
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
      </div>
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
      <div className="min-h-screen bg-background">
        <ActiveGameComponent heroAvatarUrl={heroAvatarUrl} onBack={() => setActiveGame(null)} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto px-4 pt-5 pb-12">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-5">
          <button
            type="button"
            onClick={() => setLocation(member?.role === "parent" ? "/dashboard" : "/kid-dashboard")}
            data-testid="button-minigames-hub-back"
            className="inline-flex items-center gap-1.5 rounded-xl bg-card border border-border px-3 py-2 text-xs font-bold text-foreground shadow-xs hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("minigames.backToBoard", "Kinderboard")}
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 dark:bg-amber-900/50 border border-amber-300 dark:border-amber-700 px-3 py-1.5">
            <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
            <span className="text-sm font-bold text-amber-900 dark:text-amber-100" style={{ fontFamily: "Fredoka, sans-serif" }}>
              {t("minigames.starsCount", { count: starsFound, defaultValue: `${starsFound} Sterne` })}
            </span>
          </div>
        </div>

        {/* Title */}
        <div className="mb-6">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 flex items-center justify-center text-white shadow-sm">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: "Fredoka, sans-serif" }}>
              {t("minigames.hubTitle", "Deine Minispiele")}
            </h1>
          </div>
          <p className="text-xs font-semibold text-muted-foreground mt-1.5">
            {t(
              "minigames.hubSubtitle",
              "1. Spiel ab 1 ⭐, danach alle 3 Sterne ein neues Spiel. Deine Sterne bleiben erhalten.",
            )}
          </p>
        </div>

        {/* All 10 Game Cards */}
        <div className="space-y-4">
          {MINIGAMES_CATALOG.map((game, index) => {
            const Icon = MINIGAME_ICONS[game.id];
            const isOpen = isMinigameUnlocked(starsFound, game.unlockStars);
            const progressPct = Math.min(100, Math.round((starsFound / game.unlockStars) * 100));

            return (
              <motion.div
                key={game.id}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index, 6) * 0.04 }}
                data-testid={`minigame-card-${game.id}`}
                className={`rounded-3xl border-2 p-4 shadow-xs transition-shadow ${
                  isOpen
                    ? "bg-card border-border hover:shadow-md"
                    : "bg-muted/50 border-border/70"
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`h-14 w-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                      isOpen
                        ? `bg-gradient-to-br ${game.gradient} text-white`
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {isOpen ? <Icon className="h-7 w-7" /> : <Lock className="h-6 w-6" />}
                  </div>

                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-bold text-muted-foreground mb-1">
                      {t(game.badgeKey, game.defaultBadge)}
                    </span>
                    <h2 className="text-lg font-bold text-foreground leading-tight" style={{ fontFamily: "Fredoka, sans-serif" }}>
                      {t(game.titleKey, game.defaultTitle)}
                    </h2>
                    <p className="text-xs text-muted-foreground font-medium mt-1 leading-snug">
                      {t(game.subtitleKey, game.defaultSubtitle)}
                    </p>

                    <div className="mt-3.5 flex items-center justify-between gap-2">
                      {isOpen ? (
                        <>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {t("minigames.unlockedAt", {
                              stars: game.unlockStars,
                              defaultValue: `Frei ab ${game.unlockStars} ⭐`,
                            })}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenGame(game.id)}
                            data-testid={`button-play-minigame-${game.id}`}
                            className="rounded-xl bg-primary text-primary-foreground px-4 py-2 text-xs font-bold shadow-xs hover:opacity-95 transition-opacity cursor-pointer"
                          >
                            {t("minigames.play", "Spielen")} →
                          </button>
                        </>
                      ) : (
                        <div className="w-full">
                          <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground mb-1">
                            <span>
                              {t("minigames.unlockAtStars", {
                                stars: game.unlockStars,
                                defaultValue: `Ab ${game.unlockStars} ⭐`,
                              })}
                            </span>
                            <span>
                              {starsFound} / {game.unlockStars}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full rounded-full bg-amber-400 transition-all"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
