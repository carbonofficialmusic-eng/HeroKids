import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { FlipHorizontal2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";

interface MirrorRound {
  size: number;
  twoColors: boolean;
  /** left grid values: 0 = empty, 1 = indigo, 2 = amber */
  left: number[][];
}

function buildMirrorRounds(level: MinigameDifficulty): MirrorRound[] {
  const size = level === "easy" ? 3 : 4;
  const twoColors = level === "hard";
  const tileCount = level === "easy" ? 3 : level === "medium" ? 5 : 6;

  return Array.from({ length: 5 }, () => {
    const grid = Array.from({ length: size }, () => Array(size).fill(0));
    const coords: [number, number][] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) coords.push([r, c]);
    }
    for (let i = coords.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [coords[i], coords[j]] = [coords[j], coords[i]];
    }
    for (let k = 0; k < tileCount; k++) {
      const [r, c] = coords[k];
      grid[r][c] = twoColors && k % 2 === 1 ? 2 : 1;
    }
    return { size, twoColors, left: grid };
  });
}

function getExpectedRight(left: number[][]): number[][] {
  return left.map((row) => [...row].reverse());
}

export function GameSpiegelbild({
  heroAvatarUrl,
  onBack,
}: {
  heroAvatarUrl?: string;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [level, setLevel] = useState<MinigameDifficulty>("easy");
  const [seed, setSeed] = useState(0);
  const rounds = useMemo(() => buildMirrorRounds(level), [level, seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const round = rounds[roundIdx];
  const [rightGrid, setRightGrid] = useState<number[][]>(() =>
    Array.from({ length: round.size }, () => Array(round.size).fill(0)),
  );
  const [activeBrush, setActiveBrush] = useState<1 | 2>(1);
  const [roundSolved, setRoundSolved] = useState(false);
  const [done, setDone] = useState(false);

  const resetAll = (nextLevel: MinigameDifficulty) => {
    const nextSize = nextLevel === "easy" ? 3 : 4;
    setLevel(nextLevel);
    setSeed((s) => s + 1);
    setRoundIdx(0);
    setRightGrid(Array.from({ length: nextSize }, () => Array(nextSize).fill(0)));
    setActiveBrush(1);
    setRoundSolved(false);
    setDone(false);
  };

  const handleCellTap = (r: number, c: number) => {
    if (roundSolved) return;
    const next = rightGrid.map((row) => [...row]);
    if (round.twoColors) {
      next[r][c] = next[r][c] === activeBrush ? 0 : activeBrush;
    } else {
      next[r][c] = next[r][c] === 0 ? 1 : 0;
    }
    setRightGrid(next);

    const expected = getExpectedRight(round.left);
    const matches = expected.every((row, ri) =>
      row.every((val, ci) => next[ri][ci] === val),
    );
    if (matches) {
      setRoundSolved(true);
      window.setTimeout(() => {
        if (roundIdx + 1 >= rounds.length) {
          setDone(true);
        } else {
          const nextRoundIdx = roundIdx + 1;
          setRoundIdx(nextRoundIdx);
          setRightGrid(
            Array.from({ length: rounds[nextRoundIdx].size }, () =>
              Array(rounds[nextRoundIdx].size).fill(0),
            ),
          );
          setRoundSolved(false);
        }
      }, 950);
    }
  };

  const tileClass = (val: number) =>
    val === 1
      ? "bg-gradient-to-br from-indigo-400 to-indigo-600 border-indigo-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_4px_10px_-4px_rgba(99,102,241,0.7)]"
      : val === 2
      ? "bg-gradient-to-br from-[#FFE07D] to-[#FFC947] border-amber-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_4px_10px_-4px_rgba(255,201,71,0.7)]"
      : "bg-[#EDF5FC] border-[#CFE0EE] dark:bg-[#132437] dark:border-[#2C445C]";

  return (
    <MiniGameShell
      title={t("minigames.games.spiegelbild.title", "Spiegelbild")}
      accent="indigo"
      icon={<FlipHorizontal2 className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={resetAll}
      roundIdx={roundIdx}
      totalRounds={rounds.length}
      roundSolved={roundSolved}
      done={done}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.spiegelbild.doneTitle", "Perfekt gespiegelt!")}
      doneSubtitle={t("minigames.games.spiegelbild.doneSubtitle", "Du hast ein echtes Auge für Symmetrie.")}
      onBack={onBack}
      onRestart={() => resetAll(level)}
    >
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold text-foreground" style={{ fontFamily: "Fredoka, sans-serif" }}>
          {t("minigames.games.spiegelbild.prompt", "Spiegele das linke Muster nach rechts!")}
        </h2>
        <p className="text-xs font-semibold text-muted-foreground mt-1">
          {round.twoColors
            ? t("minigames.games.spiegelbild.hintTwoColors", "Wähle unten die Farbe und tippe rechts die Kacheln an.")
            : t("minigames.games.spiegelbild.hintOneColor", "Tippe rechts auf die passenden Felder.")}
        </p>
      </div>

      {/* Twin Grids with Shimmering Mirror Axis */}
      <div className="flex items-center justify-center gap-3 my-auto py-3">
        {/* Left Reference Grid */}
        <div
          className="grid gap-1.5 p-2.5 rounded-2xl bg-white/90 dark:bg-[#1A2C40] border-2 border-[#CFE0EE] dark:border-[#344D63] shadow-sm"
          style={{ gridTemplateColumns: `repeat(${round.size}, minmax(0, 1fr))` }}
        >
          {round.left.map((row, ri) =>
            row.map((val, ci) => (
              <div
                key={`l-${ri}-${ci}`}
                className={`rounded-lg border-2 ${round.size === 3 ? "h-11 w-11" : "h-9 w-9"} ${tileClass(val)}`}
              />
            )),
          )}
        </div>

        {/* Mirror Axis */}
        <motion.div
          animate={reducedMotion ? undefined : { opacity: [0.65, 1, 0.65] }}
          transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
          className="w-1.5 self-stretch rounded-full bg-gradient-to-b from-[#00C9E8] via-indigo-400 to-[#00C9E8] shadow-[0_0_12px_rgba(0,201,232,0.65)]"
        />

        {/* Right Interactive Grid */}
        <div
          className={`grid gap-1.5 p-2.5 rounded-2xl border-2 shadow-sm transition-colors ${
            roundSolved
              ? "bg-emerald-50 dark:bg-[#24DBA0]/15 border-[#24DBA0]"
              : "bg-white/90 dark:bg-[#1A2C40] border-indigo-400/70"
          }`}
          style={{ gridTemplateColumns: `repeat(${round.size}, minmax(0, 1fr))` }}
        >
          {rightGrid.map((row, ri) =>
            row.map((val, ci) => (
              <motion.button
                key={`r-${ri}-${ci}`}
                type="button"
                onClick={() => handleCellTap(ri, ci)}
                data-testid={`minigame-spiegel-cell-${ri}-${ci}`}
                whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                animate={
                  reducedMotion
                    ? undefined
                    : val !== 0
                    ? { scale: [0.85, 1.06, 1] }
                    : { scale: 1 }
                }
                transition={{ duration: 0.18 }}
                className={`rounded-lg border-2 cursor-pointer transition-colors ${
                  round.size === 3 ? "h-11 w-11" : "h-9 w-9"
                } ${tileClass(val)}`}
              />
            )),
          )}
        </div>
      </div>

      {/* Color Picker for Hard Level */}
      {round.twoColors && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setActiveBrush(1)}
            data-testid="button-spiegel-color-1"
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold border-2 cursor-pointer ${
              activeBrush === 1
                ? "bg-indigo-500 text-white border-indigo-600 shadow-xs"
                : "bg-card text-foreground border-border"
            }`}
          >
            <span className="h-3.5 w-3.5 rounded-full bg-indigo-400 border border-white" />
            {t("minigames.games.spiegelbild.colorBlue", "Blau")}
          </button>
          <button
            type="button"
            onClick={() => setActiveBrush(2)}
            data-testid="button-spiegel-color-2"
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold border-2 cursor-pointer ${
              activeBrush === 2
                ? "bg-amber-400 text-amber-950 border-amber-500 shadow-xs"
                : "bg-card text-foreground border-border"
            }`}
          >
            <span className="h-3.5 w-3.5 rounded-full bg-amber-300 border border-amber-700" />
            {t("minigames.games.spiegelbild.colorGold", "Gold")}
          </button>
        </div>
      )}
    </MiniGameShell>
  );
}
