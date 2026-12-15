import React, { useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowLeft, RotateCcw, Sparkles, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import confetti from "canvas-confetti";
import type { MinigameAccent, MinigameDifficulty } from "@/lib/minigames-config";

export function SparkleBurst({ active }: { active: boolean }) {
  const reducedMotion = useReducedMotion();
  if (!active || reducedMotion) return null;

  const particles = [
    { x: -46, y: -38, delay: 0, color: "#f59e0b", size: 16 },
    { x: 48, y: -34, delay: 0.04, color: "#06b6d4", size: 14 },
    { x: -58, y: 12, delay: 0.08, color: "#10b981", size: 12 },
    { x: 56, y: 16, delay: 0.06, color: "#ec4899", size: 14 },
    { x: 0, y: -52, delay: 0.02, color: "#eab308", size: 18 },
    { x: -24, y: -48, delay: 0.1, color: "#38bdf8", size: 12 },
    { x: 26, y: -46, delay: 0.07, color: "#fb923c", size: 13 },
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
          <Star
            style={{ width: p.size, height: p.size, color: p.color, fill: p.color }}
          />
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

const ACCENT_STYLES: Record<
  MinigameAccent,
  { pill: string; activeBtn: string; bar: string; doneBorder: string; cta: string }
> = {
  sky: {
    pill: "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200",
    activeBtn: "bg-sky-500 text-white shadow-xs",
    bar: "from-sky-400 to-cyan-500",
    doneBorder: "border-sky-200 dark:border-sky-800",
    cta: "from-sky-500 to-cyan-500",
  },
  amber: {
    pill: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200",
    activeBtn: "bg-amber-500 text-white shadow-xs",
    bar: "from-amber-400 to-orange-500",
    doneBorder: "border-amber-200 dark:border-amber-800",
    cta: "from-amber-400 to-orange-500",
  },
  emerald: {
    pill: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
    activeBtn: "bg-emerald-500 text-white shadow-xs",
    bar: "from-emerald-400 to-teal-500",
    doneBorder: "border-emerald-200 dark:border-emerald-800",
    cta: "from-emerald-500 to-teal-500",
  },
  violet: {
    pill: "bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200",
    activeBtn: "bg-violet-500 text-white shadow-xs",
    bar: "from-violet-400 to-purple-500",
    doneBorder: "border-violet-200 dark:border-violet-800",
    cta: "from-violet-500 to-purple-600",
  },
  rose: {
    pill: "bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200",
    activeBtn: "bg-rose-500 text-white shadow-xs",
    bar: "from-rose-400 to-pink-500",
    doneBorder: "border-rose-200 dark:border-rose-800",
    cta: "from-rose-500 to-pink-500",
  },
  indigo: {
    pill: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200",
    activeBtn: "bg-indigo-500 text-white shadow-xs",
    bar: "from-indigo-400 to-blue-500",
    doneBorder: "border-indigo-200 dark:border-indigo-800",
    cta: "from-indigo-500 to-blue-600",
  },
  teal: {
    pill: "bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-200",
    activeBtn: "bg-teal-500 text-white shadow-xs",
    bar: "from-teal-400 to-cyan-500",
    doneBorder: "border-teal-200 dark:border-teal-800",
    cta: "from-teal-500 to-cyan-600",
  },
  orange: {
    pill: "bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-200",
    activeBtn: "bg-orange-500 text-white shadow-xs",
    bar: "from-orange-400 to-red-500",
    doneBorder: "border-orange-200 dark:border-orange-800",
    cta: "from-orange-500 to-red-500",
  },
};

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
  const styles = ACCENT_STYLES[accent];

  useEffect(() => {
    if (!done || reducedMotion) return;
    try {
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.6 },
        colors: ["#00A8B5", "#F59E0B", "#10B981", "#38BDF8", "#F472B6"],
      });
    } catch {
      // ignore confetti errors in headless/test environments
    }
  }, [done, reducedMotion]);

  return (
    <div className="min-h-screen w-full max-w-md mx-auto px-4 pt-5 pb-10 flex flex-col">
      <SparkleBurst active={roundSolved} />

      {/* Top Navigation */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <button
          type="button"
          onClick={onBack}
          data-testid="button-minigame-back"
          className="inline-flex items-center gap-1.5 rounded-xl bg-card border border-border px-3 py-1.5 text-xs font-bold text-foreground shadow-xs hover:bg-accent transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("minigames.back", "Zurück")}
        </button>

        <div className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${styles.pill}`}>
          {icon}
          <span className="truncate max-w-[170px]">{title}</span>
        </div>

        <button
          type="button"
          onClick={onRestart}
          aria-label={t("minigames.restart", "Neu starten")}
          data-testid="button-minigame-restart"
          className="rounded-xl bg-card border border-border p-2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {/* 3 Difficulty Levels */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-card p-1.5 border border-border mb-4 shadow-xs">
        {(
          [
            { id: "easy", label: t("minigames.level.easy", "Leicht"), stars: 1 },
            { id: "medium", label: t("minigames.level.medium", "Mittel"), stars: 2 },
            { id: "hard", label: t("minigames.level.hard", "Knifflig"), stars: 3 },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangeLevel(item.id)}
            data-testid={`button-minigame-level-${item.id}`}
            className={`rounded-xl py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              level === item.id ? styles.activeBtn : "text-muted-foreground hover:bg-accent/50"
            }`}
          >
            {item.label} {"⭐".repeat(item.stars)}
          </button>
        ))}
      </div>

      {/* 5-Round Progress */}
      <div className="flex items-center gap-2 mb-4">
        <div className="flex-1 flex gap-1.5">
          {Array.from({ length: totalRounds }).map((_, idx) => (
            <div key={idx} className="h-2.5 flex-1 rounded-full bg-muted overflow-hidden">
              <motion.div
                className={`h-full rounded-full bg-gradient-to-r ${styles.bar}`}
                initial={false}
                animate={{
                  width:
                    done || idx < roundIdx || (idx === roundIdx && roundSolved)
                      ? "100%"
                      : idx === roundIdx
                      ? "45%"
                      : "0%",
                }}
                transition={{ duration: reducedMotion ? 0 : 0.3 }}
              />
            </div>
          ))}
        </div>
        <span className="text-xs font-bold text-muted-foreground" style={{ fontFamily: "Fredoka, sans-serif" }}>
          {Math.min(roundIdx + 1, totalRounds)}/{totalRounds}
        </span>
      </div>

      {/* Game Body or Finish Celebration */}
      <AnimatePresence mode="wait">
        {done ? (
          <motion.div
            key="done"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`flex-1 flex flex-col items-center justify-center rounded-3xl bg-card border-2 ${styles.doneBorder} p-6 text-center shadow-sm`}
            data-testid="minigame-done-screen"
          >
            {heroAvatarUrl ? (
              <motion.img
                src={heroAvatarUrl}
                alt=""
                animate={reducedMotion ? undefined : { y: [0, -10, 0] }}
                transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
                className="h-28 w-28 object-contain mb-3"
              />
            ) : (
              <Sparkles className="h-14 w-14 text-amber-400 mb-3" />
            )}
            <h2 className="text-2xl font-bold text-foreground" style={{ fontFamily: "Fredoka, sans-serif" }}>
              {doneTitle}
            </h2>
            <p className="text-sm text-muted-foreground font-medium mt-1.5 max-w-xs">
              {doneSubtitle}
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-2.5 w-full max-w-xs">
              <button
                type="button"
                onClick={onRestart}
                data-testid="button-minigame-play-again"
                className={`flex-1 rounded-2xl bg-gradient-to-r ${styles.cta} text-white px-5 py-3 text-sm font-bold shadow-md cursor-pointer`}
                style={{ fontFamily: "Fredoka, sans-serif" }}
              >
                {t("minigames.playAgain", "Nochmal spielen")}
              </button>
              <button
                type="button"
                onClick={onBack}
                className="flex-1 rounded-2xl bg-muted text-foreground px-5 py-3 text-sm font-bold cursor-pointer"
              >
                {t("minigames.allGames", "Alle Spiele")}
              </button>
            </div>
          </motion.div>
        ) : (
          <div className="flex-1 flex flex-col">{children}</div>
        )}
      </AnimatePresence>
    </div>
  );
}
