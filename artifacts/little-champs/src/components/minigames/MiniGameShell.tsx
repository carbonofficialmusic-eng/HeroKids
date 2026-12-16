import React, { useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowLeft, RotateCcw, Sparkles, Star, Trophy } from "lucide-react";
import { useTranslation } from "react-i18next";
import confetti from "canvas-confetti";
import type { MinigameAccent, MinigameDifficulty } from "@/lib/minigames-config";
import { MINIGAME_ACCENT_TOKENS, MINIGAME_SURFACES } from "./minigame-theme";

export function SparkleBurst({ active }: { active: boolean }) {
  const reducedMotion = useReducedMotion();
  if (!active || reducedMotion) return null;

  const particles = [
    { x: -46, y: -38, delay: 0, color: "#FFC947", size: 16 },
    { x: 48, y: -34, delay: 0.04, color: "#00C9E8", size: 14 },
    { x: -58, y: 12, delay: 0.08, color: "#24DBA0", size: 12 },
    { x: 56, y: 16, delay: 0.06, color: "#F472B6", size: 14 },
    { x: 0, y: -52, delay: 0.02, color: "#FFC947", size: 18 },
    { x: -24, y: -48, delay: 0.1, color: "#00D9CD", size: 12 },
    { x: 26, y: -46, delay: 0.07, color: "#FB923C", size: 13 },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
      {particles.map((p, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 1, scale: 0.2, x: 0, y: 0, rotate: 0 }}
          animate={{ opacity: 0, scale: 1.2, x: p.x * 2, y: p.y * 2, rotate: 160 }}
          transition={{ duration: 0.7, delay: p.delay, ease: "easeOut" }}
          className="absolute"
        >
          <Star style={{ width: p.size, height: p.size, color: p.color, fill: p.color }} />
        </motion.div>
      ))}
    </div>
  );
}

interface MiniGameShellProps {
  title: string;
  accent: MinigameAccent;
  icon: React.ReactNode;
  level: MinigameDifficulty;
  onChangeLevel: (level: MinigameDifficulty) => void;
  roundIdx: number;
  totalRounds: number;
  roundSolved: boolean;
  done: boolean;
  heroAvatarUrl?: string;
  doneTitle: string;
  doneSubtitle: string;
  onBack: () => void;
  onRestart: () => void;
  children: React.ReactNode;
}

export function MiniGameShell({
  title,
  accent,
  icon,
  level,
  onChangeLevel,
  roundIdx,
  totalRounds,
  roundSolved,
  done,
  heroAvatarUrl,
  doneTitle,
  doneSubtitle,
  onBack,
  onRestart,
  children,
}: MiniGameShellProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const styles = MINIGAME_ACCENT_TOKENS[accent];

  useEffect(() => {
    if (!done || reducedMotion) return;
    try {
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.6 },
        colors: ["#00C9E8", "#FFC947", "#24DBA0", "#00D9CD", "#F472B6"],
      });
    } catch {
      // ignore confetti errors in headless/test environments
    }
  }, [done, reducedMotion]);

  const difficultyItems = [
    { id: "easy" as const, label: t("minigames.level.easy", "Leicht"), stars: "★" },
    { id: "medium" as const, label: t("minigames.level.medium", "Mittel"), stars: "★★" },
    { id: "hard" as const, label: t("minigames.level.hard", "Knifflig"), stars: "★★★" },
  ];

  return (
    <div className="min-h-screen w-full max-w-md sm:max-w-lg lg:max-w-xl mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.75rem,env(safe-area-inset-bottom))] flex flex-col sm:justify-center">
      <SparkleBurst active={roundSolved} />

      {/* GameHeader: circular back left, icon + title center, circular restart right */}
      <header className="flex items-center justify-between gap-2 mb-3">
        <motion.button
          type="button"
          whileTap={reducedMotion ? undefined : { scale: 0.92 }}
          onClick={onBack}
          aria-label={t("minigames.back", "Zurück")}
          data-testid="button-minigame-back"
          className={`h-11 w-11 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${MINIGAME_SURFACES.secondaryBtn}`}
        >
          <ArrowLeft className="h-5 w-5" />
        </motion.button>

        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`h-8 w-8 rounded-xl bg-gradient-to-br ${styles.iconBg} text-white flex items-center justify-center shadow-[0_3px_10px_-2px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.35)] shrink-0`}
          >
            {icon}
          </span>
          <h1
            className={`text-lg sm:text-xl font-bold truncate ${MINIGAME_SURFACES.heading}`}
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {title}
          </h1>
        </div>

        <motion.button
          type="button"
          whileTap={reducedMotion ? undefined : { scale: 0.92 }}
          onClick={onRestart}
          aria-label={t("minigames.restart", "Neu starten")}
          data-testid="button-minigame-restart"
          className={`h-11 w-11 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${MINIGAME_SURFACES.secondaryBtn}`}
        >
          <RotateCcw className="h-4 w-4" />
        </motion.button>
      </header>

      {/* DifficultySelector */}
      <div className="grid grid-cols-3 gap-2 mb-3.5">
        {difficultyItems.map((item) => {
          const active = level === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.96 }}
              onClick={() => onChangeLevel(item.id)}
              data-testid={`button-minigame-level-${item.id}`}
              className={`min-h-[40px] rounded-2xl px-2 py-1.5 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                active
                  ? styles.activeBtn
                  : "bg-white/90 border border-[#CFE0EE] text-[#526A82] hover:text-[#0E2238] dark:bg-[#1A2C40] dark:border-[#344D63] dark:text-[#A7B8CB] dark:hover:text-[#F4F7FC]"
              }`}
            >
              <span>{item.label}</span>
              <span className={active ? "text-[#FFE699]" : "text-[#FFC947]"}>{item.stars}</span>
            </motion.button>
          );
        })}
      </div>

      {/* GameProgress: rounded segments + numeric counter */}
      <div className="flex items-center gap-2.5 mb-4">
        <div className="flex-1 flex gap-1.5">
          {Array.from({ length: totalRounds }).map((_, idx) => {
            const isCompleted = done || idx < roundIdx || (idx === roundIdx && roundSolved);
            const isCurrent = !done && idx === roundIdx && !roundSolved;
            return (
              <div
                key={idx}
                className="h-2.5 flex-1 rounded-full bg-[#D7E6F3] dark:bg-[#1A2C40] border border-[#C6DAEC] dark:border-[#344D63]/70 overflow-hidden"
              >
                <motion.div
                  className={`h-full rounded-full bg-gradient-to-r ${styles.bar}`}
                  initial={false}
                  animate={{
                    width: isCompleted ? "100%" : isCurrent ? "45%" : "0%",
                  }}
                  transition={{ duration: reducedMotion ? 0 : 0.32 }}
                />
              </div>
            );
          })}
        </div>
        <span
          className={`text-xs font-bold tabular-nums ${MINIGAME_SURFACES.subtext}`}
          style={{ fontFamily: "Fredoka, sans-serif" }}
        >
          {Math.min(done ? totalRounds : roundIdx + 1, totalRounds)}/{totalRounds}
        </span>
      </div>

      {/* Game Body or Unified Celebratory GameResultModal */}
      <AnimatePresence mode="wait">
        {done ? (
          <motion.div
            key="done"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className={`my-auto sm:my-0 flex flex-col items-center justify-center rounded-3xl border-2 px-6 py-8 sm:px-8 sm:py-10 text-center ${MINIGAME_SURFACES.card} ${styles.doneBorder}`}
            data-testid="minigame-done-screen"
          >
            {/* Golden Trophy + Floating Hero */}
            <div className="relative mb-3">
              <div className="absolute -inset-3 rounded-full bg-[#FFC947]/15 blur-xl pointer-events-none" />
              {heroAvatarUrl ? (
                <motion.img
                  src={heroAvatarUrl}
                  alt=""
                  animate={reducedMotion ? undefined : { y: [0, -8, 0] }}
                  transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
                  className="relative h-28 w-28 object-contain drop-shadow-lg"
                />
              ) : (
                <div className="relative h-20 w-20 rounded-3xl bg-gradient-to-br from-[#FFC947] to-[#F97316] flex items-center justify-center text-white shadow-lg">
                  <Trophy className="h-10 w-10" />
                </div>
              )}
              <div className="absolute -bottom-1 -right-2 h-9 w-9 rounded-full bg-gradient-to-br from-[#FFC947] to-[#F59E0B] border-2 border-white dark:border-[#1A2C40] flex items-center justify-center shadow-md">
                <Trophy className="h-4 w-4 text-[#081522]" />
              </div>
            </div>

            {/* Completed Rounds Pill */}
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#24DBA0]/15 border border-[#24DBA0]/40 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:text-[#24DBA0] mb-2">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {t("minigames.solvedCount", {
                  solved: totalRounds,
                  total: totalRounds,
                  defaultValue: `${totalRounds} von ${totalRounds} geschafft`,
                })}
              </span>
            </div>

            <h2
              className={`text-2xl font-bold ${MINIGAME_SURFACES.heading}`}
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {doneTitle}
            </h2>
            <p className={`text-sm font-medium mt-1.5 max-w-xs ${MINIGAME_SURFACES.subtext}`}>
              {doneSubtitle}
            </p>

            {/* Primary & Secondary Actions */}
            <div className="mt-6 flex flex-col sm:flex-row gap-2.5 w-full max-w-xs">
              <motion.button
                type="button"
                whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                onClick={onRestart}
                data-testid="button-minigame-play-again"
                className={`flex-1 min-h-[46px] rounded-2xl bg-gradient-to-r ${styles.cta} text-white px-5 py-3 text-sm font-bold shadow-md cursor-pointer`}
                style={{ fontFamily: "Fredoka, sans-serif" }}
              >
                {t("minigames.playAgain", "Nochmal spielen")}
              </motion.button>
              <motion.button
                type="button"
                whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                onClick={onBack}
                className={`flex-1 min-h-[46px] rounded-2xl px-5 py-3 text-sm font-bold cursor-pointer ${MINIGAME_SURFACES.secondaryBtn}`}
                style={{ fontFamily: "Fredoka, sans-serif" }}
              >
                {t("minigames.otherGames", "Andere Spiele")}
              </motion.button>
            </div>
          </motion.div>
        ) : (
          <div className="flex flex-col">{children}</div>
        )}
      </AnimatePresence>
    </div>
  );
}
