import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Gem, Minus, Plus, Scale, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";

interface ScaleRound {
  /** Target total weight on left pan */
  leftTotal: number;
  /** Visual pieces on left pan */
  leftPieces: { kind: "unit" | "star" | "gem"; count: number }[];
  /** Optional rule legend shown for medium/hard */
  starValue: number;
  gemValue: number;
  /** Weights available to add/remove on right pan */
  allowStarOnRight: boolean;
}

function buildScaleRounds(level: MinigameDifficulty): ScaleRound[] {
  if (level === "easy") {
    const targets = [3, 5, 4, 7, 6];
    return targets.map((n) => ({
      leftTotal: n,
      leftPieces: [{ kind: "unit", count: n }],
      starValue: 2,
      gemValue: 3,
      allowStarOnRight: false,
    }));
  }
  if (level === "medium") {
    // 1 Star = 2 units
    return [
      { leftTotal: 4, leftPieces: [{ kind: "star", count: 2 }], starValue: 2, gemValue: 3, allowStarOnRight: false },
      { leftTotal: 5, leftPieces: [{ kind: "star", count: 2 }, { kind: "unit", count: 1 }], starValue: 2, gemValue: 3, allowStarOnRight: false },
      { leftTotal: 6, leftPieces: [{ kind: "star", count: 3 }], starValue: 2, gemValue: 3, allowStarOnRight: false },
      { leftTotal: 7, leftPieces: [{ kind: "star", count: 3 }, { kind: "unit", count: 1 }], starValue: 2, gemValue: 3, allowStarOnRight: false },
      { leftTotal: 8, leftPieces: [{ kind: "star", count: 4 }], starValue: 2, gemValue: 3, allowStarOnRight: false },
    ];
  }
  // Hard: 1 Star = 2, 1 Gem = 3, and kids can place Stars (2) or Units (1) on right!
  return [
    { leftTotal: 5, leftPieces: [{ kind: "gem", count: 1 }, { kind: "star", count: 1 }], starValue: 2, gemValue: 3, allowStarOnRight: true },
    { leftTotal: 6, leftPieces: [{ kind: "gem", count: 2 }], starValue: 2, gemValue: 3, allowStarOnRight: true },
    { leftTotal: 8, leftPieces: [{ kind: "gem", count: 2 }, { kind: "star", count: 1 }], starValue: 2, gemValue: 3, allowStarOnRight: true },
    { leftTotal: 9, leftPieces: [{ kind: "gem", count: 3 }], starValue: 2, gemValue: 3, allowStarOnRight: true },
    { leftTotal: 11, leftPieces: [{ kind: "gem", count: 3 }, { kind: "star", count: 1 }], starValue: 2, gemValue: 3, allowStarOnRight: true },
  ];
}

export function GameHeldenWaage({
  heroAvatarUrl,
  onBack,
}: {
  heroAvatarUrl?: string;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [level, setLevel] = useState<MinigameDifficulty>("easy");
  const rounds = useMemo(() => buildScaleRounds(level), [level]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [rightUnits, setRightUnits] = useState(0);
  const [rightStars, setRightStars] = useState(0);
  const [roundSolved, setRoundSolved] = useState(false);
  const [done, setDone] = useState(false);

  const round = rounds[roundIdx];
  const rightTotal = rightUnits + rightStars * round.starValue;
  const diff = rightTotal - round.leftTotal;
  const tiltDeg = Math.max(-16, Math.min(16, diff * 4));
  const isBalanced = rightTotal === round.leftTotal && rightTotal > 0;

  const resetAll = (nextLevel: MinigameDifficulty) => {
    setLevel(nextLevel);
    setRoundIdx(0);
    setRightUnits(0);
    setRightStars(0);
    setRoundSolved(false);
    setDone(false);
  };

  const updateRight = (nextUnits: number, nextStars: number) => {
    if (roundSolved) return;
    const clampedUnits = Math.max(0, Math.min(12, nextUnits));
    const clampedStars = Math.max(0, Math.min(6, nextStars));
    setRightUnits(clampedUnits);
    setRightStars(clampedStars);

    const total = clampedUnits + clampedStars * round.starValue;
    if (total === round.leftTotal) {
      setRoundSolved(true);
      window.setTimeout(() => {
        if (roundIdx + 1 >= rounds.length) {
          setDone(true);
        } else {
          setRoundIdx((r) => r + 1);
          setRightUnits(0);
          setRightStars(0);
          setRoundSolved(false);
        }
      }, 1050);
    }
  };

  const renderUnitDot = (key: string) => (
    <span
      key={key}
      className="h-4 w-4 rounded-full bg-sky-500 border border-sky-200 inline-block shadow-xs"
    />
  );

  return (
    <MiniGameShell
      title={t("minigames.games.heldenWaage.title", "Helden-Waage")}
      accent="amber"
      icon={<Scale className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={resetAll}
      roundIdx={roundIdx}
      totalRounds={rounds.length}
      roundSolved={roundSolved}
      done={done}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.heldenWaage.doneTitle", "Perfekt im Gleichgewicht!")}
      doneSubtitle={t("minigames.games.heldenWaage.doneSubtitle", "Du hast jede Waage exakt ausgeglichen.")}
      onBack={onBack}
      onRestart={() => resetAll(level)}
    >
      <div className="text-center mb-3">
        <h2 className="text-xl font-bold text-foreground" style={{ fontFamily: "Fredoka, sans-serif" }}>
          {t("minigames.games.heldenWaage.prompt", "Bringe die Waage genau ins Gleichgewicht!")}
        </h2>
        {level !== "easy" && (
          <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-100">
            <span className="inline-flex items-center gap-1">
              <Star className="h-4 w-4 fill-amber-400 text-amber-500" /> = 2
            </span>
            {level === "hard" && (
              <span className="inline-flex items-center gap-1">
                <Gem className="h-4 w-4 text-violet-500" /> = 3
              </span>
            )}
          </div>
        )}
      </div>

      {/* Animated Balance Scale */}
      <div className="flex-1 flex flex-col items-center justify-center py-4 min-h-[210px]">
        <motion.div
          animate={{ rotate: reducedMotion ? 0 : tiltDeg }}
          transition={{ type: "spring", stiffness: 160, damping: 14 }}
          className="relative w-full max-w-[300px] flex items-end justify-between px-2"
        >
          {/* Left Pan */}
          <div className="w-[116px] flex flex-col items-center">
            <div className="min-h-[64px] w-full rounded-2xl bg-card border-2 border-border p-2 flex flex-wrap items-center justify-center gap-1 shadow-xs">
              {round.leftPieces.map((piece, pIdx) =>
                Array.from({ length: piece.count }).map((_, i) => {
                  if (piece.kind === "star") {
                    return <Star key={`ls-${pIdx}-${i}`} className="h-5 w-5 fill-amber-400 text-amber-500" />;
                  }
                  if (piece.kind === "gem") {
                    return <Gem key={`lg-${pIdx}-${i}`} className="h-5 w-5 text-violet-500" />;
                  }
                  return renderUnitDot(`lu-${pIdx}-${i}`);
                }),
              )}
            </div>
            <div className="h-3 w-1 bg-slate-400 dark:bg-slate-600" />
          </div>

          {/* Right Pan */}
          <div className="w-[116px] flex flex-col items-center">
            <div
              data-testid="minigame-waage-right-pan"
              className={`min-h-[64px] w-full rounded-2xl border-2 p-2 flex flex-wrap items-center justify-center gap-1 shadow-xs transition-colors ${
                isBalanced
                  ? "bg-amber-50 dark:bg-amber-950/50 border-amber-400 ring-2 ring-amber-300/60"
                  : "bg-card border-sky-300 dark:border-sky-700"
              }`}
            >
              {rightStars === 0 && rightUnits === 0 ? (
                <span className="text-xs font-bold text-muted-foreground">?</span>
              ) : (
                <>
                  {Array.from({ length: rightStars }).map((_, i) => (
                    <Star key={`rs-${i}`} className="h-5 w-5 fill-amber-400 text-amber-500" />
                  ))}
                  {Array.from({ length: rightUnits }).map((_, i) => renderUnitDot(`ru-${i}`))}
                </>
              )}
            </div>
            <div className="h-3 w-1 bg-slate-400 dark:bg-slate-600" />
          </div>

          {/* Beam */}
          <div
            className={`absolute bottom-0 left-4 right-4 h-2.5 rounded-full transition-colors ${
              isBalanced
                ? "bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.8)]"
                : "bg-slate-500 dark:bg-slate-400"
            }`}
          />
        </motion.div>

        {/* Fulcrum */}
        <div className="w-0 h-0 border-l-[18px] border-r-[18px] border-b-[28px] border-l-transparent border-r-transparent border-b-slate-500 dark:border-b-slate-400 -mt-0.5" />
        <div className="h-2.5 w-24 rounded-full bg-slate-400 dark:bg-slate-600" />
      </div>

      {/* Weight Controls */}
      <div className="space-y-2.5 mt-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-card border border-border px-3 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-5 w-5 rounded-full bg-sky-500 border border-sky-200 inline-block" />
            <span className="text-xs font-bold text-foreground">
              {t("minigames.games.heldenWaage.unitWeight", "1er-Stein")} ({rightUnits})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={roundSolved || rightUnits === 0}
              onClick={() => updateRight(rightUnits - 1, rightStars)}
              data-testid="button-waage-unit-minus"
              className="h-9 w-9 rounded-xl bg-muted flex items-center justify-center text-foreground cursor-pointer disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={roundSolved || rightUnits >= 12}
              onClick={() => updateRight(rightUnits + 1, rightStars)}
              data-testid="button-waage-unit-plus"
              className="h-9 w-9 rounded-xl bg-sky-500 text-white flex items-center justify-center shadow-xs cursor-pointer disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {round.allowStarOnRight && (
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-card border border-border px-3 py-2.5">
            <div className="flex items-center gap-2">
              <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
              <span className="text-xs font-bold text-foreground">
                {t("minigames.games.heldenWaage.starWeight", "2er-Stern")} ({rightStars})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={roundSolved || rightStars === 0}
                onClick={() => updateRight(rightUnits, rightStars - 1)}
                data-testid="button-waage-star-minus"
                className="h-9 w-9 rounded-xl bg-muted flex items-center justify-center text-foreground cursor-pointer disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={roundSolved || rightStars >= 6}
                onClick={() => updateRight(rightUnits, rightStars + 1)}
                data-testid="button-waage-star-plus"
                className="h-9 w-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs cursor-pointer disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </MiniGameShell>
  );
}
