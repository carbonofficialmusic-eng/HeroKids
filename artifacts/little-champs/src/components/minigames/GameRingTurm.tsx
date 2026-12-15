import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Crown, Layers } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";

/** Pegs hold ring sizes from bottom (index 0, largest) to top (last index, smallest). */
export type TowerPegs = [number[], number[], number[]];

export function createInitialPegs(ringCount: number): TowerPegs {
  const stack = Array.from({ length: ringCount }, (_, i) => ringCount - i);
  return [stack, [], []];
}

export function canPlaceRing(pegs: TowerPegs, fromIdx: number, toIdx: number): boolean {
  if (fromIdx === toIdx) return false;
  const source = pegs[fromIdx];
  const target = pegs[toIdx];
  if (!source || source.length === 0) return false;
  const movingRing = source[source.length - 1];
  const topTarget = target[target.length - 1];
  return topTarget === undefined || movingRing < topTarget;
}

export function isTowerSolved(pegs: TowerPegs, ringCount: number): boolean {
  return pegs[2].length === ringCount;
}

const RING_STYLES: Record<number, { bg: string; widthPct: number }> = {
  1: { bg: "from-sky-400 to-cyan-500 border-sky-200", widthPct: 38 },
  2: { bg: "from-emerald-400 to-teal-500 border-emerald-200", widthPct: 52 },
  3: { bg: "from-amber-400 to-orange-500 border-amber-200", widthPct: 66 },
  4: { bg: "from-rose-400 to-pink-500 border-rose-200", widthPct: 80 },
  5: { bg: "from-violet-500 to-purple-600 border-violet-200", widthPct: 94 },
};

export function GameRingTurm({
  heroAvatarUrl,
  onBack,
}: {
  heroAvatarUrl?: string;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [level, setLevel] = useState<MinigameDifficulty>("easy");

  const ringCount = level === "easy" ? 3 : level === "medium" ? 4 : 5;
  const [pegs, setPegs] = useState<TowerPegs>(() => createInitialPegs(3));
  const [selectedPeg, setSelectedPeg] = useState<number | null>(null);
  const [wrongPeg, setWrongPeg] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);
  const [done, setDone] = useState(false);

  const resetAll = (nextLevel: MinigameDifficulty) => {
    const nextCount = nextLevel === "easy" ? 3 : nextLevel === "medium" ? 4 : 5;
    setLevel(nextLevel);
    setPegs(createInitialPegs(nextCount));
    setSelectedPeg(null);
    setWrongPeg(null);
    setMoves(0);
    setSolved(false);
    setDone(false);
  };

  const handlePegClick = (pegIdx: number) => {
    if (solved || done) return;

    if (selectedPeg === null) {
      if (pegs[pegIdx].length > 0) {
        setSelectedPeg(pegIdx);
        setWrongPeg(null);
      }
      return;
    }

    if (selectedPeg === pegIdx) {
      setSelectedPeg(null);
      return;
    }

    if (canPlaceRing(pegs, selectedPeg, pegIdx)) {
      const nextPegs: TowerPegs = [
        [...pegs[0]],
        [...pegs[1]],
        [...pegs[2]],
      ];
      const ring = nextPegs[selectedPeg].pop()!;
      nextPegs[pegIdx].push(ring);
      setPegs(nextPegs);
      setSelectedPeg(null);
      setWrongPeg(null);
      setMoves((m) => m + 1);

      if (isTowerSolved(nextPegs, ringCount)) {
        setSolved(true);
        window.setTimeout(() => setDone(true), 900);
      }
    } else {
      setWrongPeg(pegIdx);
      window.setTimeout(() => setWrongPeg(null), 420);
    }
  };

  return (
    <MiniGameShell
      title={t("minigames.games.ringTurm.title", "Ring-Turm")}
      accent="amber"
      icon={<Layers className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={resetAll}
      roundIdx={Math.min(pegs[2].length, Math.max(0, ringCount - 1))}
      totalRounds={ringCount}
      roundSolved={solved}
      done={done}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.ringTurm.doneTitle", "Turm-Meister!")}
      doneSubtitle={t("minigames.games.ringTurm.doneSubtitle", {
        moves,
        defaultValue: `Alle Ringe perfekt umgestapelt – in ${moves} Zügen!`,
      })}
      onBack={onBack}
      onRestart={() => resetAll(level)}
    >
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-card border border-border px-4 py-2.5 mb-3 shadow-xs">
        <div>
          <p className="text-sm font-bold text-foreground" style={{ fontFamily: "Fredoka, sans-serif" }}>
            {wrongPeg !== null
              ? t("minigames.games.ringTurm.ruleHint", "Nur kleinere Ringe auf größere!")
              : t("minigames.games.ringTurm.prompt", "Baue den Turm ganz rechts auf!")}
          </p>
        </div>
        <span className="rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-100 px-2.5 py-0.5 text-xs font-bold whitespace-nowrap">
          {t("minigames.games.ringTurm.movesCount", {
            moves,
            defaultValue: `${moves} Züge`,
          })}
        </span>
      </div>

      {/* 3 Interactive Pegs */}
      <div className="flex-1 flex flex-col justify-center py-4">
        <div className="grid grid-cols-3 gap-2.5 items-end">
          {pegs.map((stack, pegIdx) => {
            const isSelected = selectedPeg === pegIdx;
            const isWrong = wrongPeg === pegIdx;
            const isGoalPeg = pegIdx === 2;
            const canDropHere =
              selectedPeg !== null &&
              selectedPeg !== pegIdx &&
              canPlaceRing(pegs, selectedPeg, pegIdx);

            return (
              <motion.button
                key={pegIdx}
                type="button"
                onClick={() => handlePegClick(pegIdx)}
                data-testid={`minigame-ringturm-peg-${pegIdx}`}
                animate={
                  reducedMotion
                    ? undefined
                    : isWrong
                    ? { x: [0, -6, 6, -4, 4, 0] }
                    : { x: 0 }
                }
                transition={{ duration: 0.32 }}
                className={`relative h-56 rounded-3xl border-2 px-1.5 pb-3 pt-8 flex flex-col justify-end items-center cursor-pointer transition-colors ${
                  isSelected
                    ? "bg-amber-50/90 dark:bg-amber-950/40 border-amber-400 shadow-md"
                    : canDropHere
                    ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400/80"
                    : isGoalPeg
                    ? "bg-amber-50/40 dark:bg-amber-950/20 border-amber-300/70 dark:border-amber-800/70"
                    : "bg-card border-border hover:border-amber-300"
                }`}
              >
                {/* Goal Crown Indicator on Right Peg */}
                {isGoalPeg && (
                  <div className="absolute top-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/60 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 dark:text-amber-200">
                    <Crown className="h-3 w-3 text-amber-500" />
                    {t("minigames.games.ringTurm.goal", "Ziel")}
                  </div>
                )}

                {/* Vertical Peg Rod */}
                <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-2.5 h-36 rounded-t-full bg-slate-300 dark:bg-slate-600" />

                {/* Stacked Rings (render top-down via flex-col-reverse) */}
                <div className="relative z-10 w-full flex flex-col-reverse items-center gap-1">
                  {stack.map((ringSize, idxInStack) => {
                    const isTopLifted = isSelected && idxInStack === stack.length - 1;
                    const style = RING_STYLES[ringSize] ?? RING_STYLES[1];
                    return (
                      <motion.div
                        key={ringSize}
                        layout={!reducedMotion}
                        animate={
                          reducedMotion
                            ? undefined
                            : isTopLifted
                            ? { y: -22, scale: 1.06 }
                            : { y: 0, scale: 1 }
                        }
                        transition={{ type: "spring", stiffness: 320, damping: 22 }}
                        style={{ width: `${style.widthPct}%` }}
                        className={`h-6 rounded-full border-2 bg-gradient-to-r ${style.bg} shadow-sm ${
                          isTopLifted ? "ring-2 ring-amber-400 shadow-lg" : ""
                        }`}
                      />
                    );
                  })}
                </div>

                {/* Peg Base */}
                <div className="relative z-10 mt-1 h-2.5 w-full rounded-full bg-slate-400/80 dark:bg-slate-500" />
              </motion.button>
            );
          })}
        </div>
      </div>

      <p className="text-center text-xs font-semibold text-muted-foreground mt-2">
        {t(
          "minigames.games.ringTurm.tapHint",
          "Tippe erst einen Stapel an, um den obersten Ring zu heben, dann den Ziel-Stab.",
        )}
      </p>
    </MiniGameShell>
  );
}
