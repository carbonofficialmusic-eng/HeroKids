import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Crown, Eraser, Flame, Grid3x3, Heart, Leaf, Star, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";
import { MINIGAME_SURFACES } from "./minigame-theme";

export interface SudokuSymbol {
  value: number;
  color: string;
  bg: string;
  Icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}

const SUDOKU_SYMBOLS: SudokuSymbol[] = [
  { value: 1, color: "#FFC947", bg: "bg-amber-400/18 border-amber-400/50", Icon: Star },
  { value: 2, color: "#00C9E8", bg: "bg-cyan-400/18 border-cyan-400/50", Icon: Zap },
  { value: 3, color: "#24DBA0", bg: "bg-emerald-400/18 border-emerald-400/50", Icon: Leaf },
  { value: 4, color: "#F43F5E", bg: "bg-rose-400/18 border-rose-400/50", Icon: Heart },
  { value: 5, color: "#A855F7", bg: "bg-violet-400/18 border-violet-400/50", Icon: Flame },
  { value: 6, color: "#F97316", bg: "bg-orange-400/18 border-orange-400/50", Icon: Crown },
];

export interface SudokuPuzzle {
  size: number;
  boxRows: number;
  boxCols: number;
  solution: number[][];
  initial: (number | null)[][];
}

const BASE_4X4: number[][] = [
  [1, 2, 3, 4],
  [3, 4, 1, 2],
  [2, 1, 4, 3],
  [4, 3, 2, 1],
];

const BASE_6X6: number[][] = [
  [1, 2, 3, 4, 5, 6],
  [4, 5, 6, 1, 2, 3],
  [2, 3, 1, 5, 6, 4],
  [5, 6, 4, 2, 3, 1],
  [3, 1, 2, 6, 4, 5],
  [6, 4, 5, 3, 1, 2],
];

function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function isSudokuMoveValid(
  grid: (number | null)[][],
  row: number,
  col: number,
  value: number,
  boxRows: number,
  boxCols: number,
): boolean {
  const size = grid.length;
  for (let c = 0; c < size; c++) {
    if (c !== col && grid[row][c] === value) return false;
  }
  for (let r = 0; r < size; r++) {
    if (r !== row && grid[r][col] === value) return false;
  }
  const startR = Math.floor(row / boxRows) * boxRows;
  const startC = Math.floor(col / boxCols) * boxCols;
  for (let r = startR; r < startR + boxRows; r++) {
    for (let c = startC; c < startC + boxCols; c++) {
      if ((r !== row || c !== col) && grid[r][c] === value) return false;
    }
  }
  return true;
}

export function isSudokuComplete(
  grid: (number | null)[][],
  boxRows: number,
  boxCols: number,
): boolean {
  const size = grid.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const val = grid[r][c];
      if (val === null) return false;
      if (!isSudokuMoveValid(grid, r, c, val, boxRows, boxCols)) return false;
    }
  }
  return true;
}

export function buildSudokuPuzzle(level: MinigameDifficulty): SudokuPuzzle {
  const isSix = level === "hard";
  const size = isSix ? 6 : 4;
  const boxRows = 2;
  const boxCols = isSix ? 3 : 2;
  const base = isSix ? BASE_6X6 : BASE_4X4;

  // Permute symbols 1..size
  const perm = shuffleArray(Array.from({ length: size }, (_, i) => i + 1));

  // Permute rows within each horizontal band (size/boxRows bands of boxRows rows)
  const bandCount = size / boxRows;
  const bandOrder = shuffleArray(Array.from({ length: bandCount }, (_, i) => i));
  const rowOrder: number[] = [];
  for (const band of bandOrder) {
    const inside = shuffleArray(Array.from({ length: boxRows }, (_, i) => band * boxRows + i));
    rowOrder.push(...inside);
  }

  // Permute columns within each vertical stack (size/boxCols stacks of boxCols cols)
  const stackCount = size / boxCols;
  const stackOrder = shuffleArray(Array.from({ length: stackCount }, (_, i) => i));
  const colOrder: number[] = [];
  for (const stack of stackOrder) {
    const inside = shuffleArray(Array.from({ length: boxCols }, (_, i) => stack * boxCols + i));
    colOrder.push(...inside);
  }

  const solution: number[][] = rowOrder.map((r) => colOrder.map((c) => perm[base[r][c] - 1]));
  const initial: (number | null)[][] = solution.map((row) => [...row]);

  const blanksTarget = level === "easy" ? 5 : level === "medium" ? 8 : 13;
  const allCoords = shuffleArray(
    Array.from({ length: size * size }, (_, idx) => ({
      r: Math.floor(idx / size),
      c: idx % size,
    })),
  );

  let removed = 0;
  for (const { r, c } of allCoords) {
    if (removed >= blanksTarget) break;
    // Keep at least 1 clue in every row and every column for kid-friendly deduction
    const rowClues = initial[r].filter((v) => v !== null).length;
    const colClues = initial.filter((row) => row[c] !== null).length;
    if (rowClues <= 1 || colClues <= 1) continue;
    initial[r][c] = null;
    removed++;
  }

  return { size, boxRows, boxCols, solution, initial };
}

function findFirstEmptyCell(grid: (number | null)[][]): { r: number; c: number } | null {
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] === null) return { r, c };
    }
  }
  return null;
}

export function GameHeldenSudoku({
  heroAvatarUrl,
  onBack,
}: {
  heroAvatarUrl?: string;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [level, setLevel] = useState<MinigameDifficulty>("easy");

  const totalRounds = 3;
  const [puzzles, setPuzzles] = useState<SudokuPuzzle[]>(() =>
    Array.from({ length: totalRounds }, () => buildSudokuPuzzle("easy")),
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const puzzle = puzzles[roundIdx];

  const [grid, setGrid] = useState<(number | null)[][]>(() =>
    puzzles[0].initial.map((row) => [...row]),
  );
  const [selected, setSelected] = useState<{ r: number; c: number } | null>(() =>
    findFirstEmptyCell(puzzles[0].initial),
  );
  const [conflictKey, setConflictKey] = useState<string | null>(null);
  const [roundSolved, setRoundSolved] = useState(false);
  const [done, setDone] = useState(false);

  const loadRound = (nextPuzzles: SudokuPuzzle[], idx: number) => {
    const nextGrid = nextPuzzles[idx].initial.map((row) => [...row]);
    setGrid(nextGrid);
    setSelected(findFirstEmptyCell(nextGrid));
    setConflictKey(null);
    setRoundSolved(false);
  };

  const resetAll = (nextLevel: MinigameDifficulty) => {
    const nextPuzzles = Array.from({ length: totalRounds }, () => buildSudokuPuzzle(nextLevel));
    setLevel(nextLevel);
    setPuzzles(nextPuzzles);
    setRoundIdx(0);
    setDone(false);
    loadRound(nextPuzzles, 0);
  };

  const activeGrid = grid;

  const handleSelectCell = (r: number, c: number) => {
    if (roundSolved || puzzle.initial[r][c] !== null) return;
    setSelected({ r, c });
    setConflictKey(null);
  };

  const handlePlaceSymbol = (value: number | null) => {
    if (roundSolved || !selected) return;
    const { r, c } = selected;
    if (puzzle.initial[r][c] !== null) return;

    if (value !== null && !isSudokuMoveValid(activeGrid, r, c, value, puzzle.boxRows, puzzle.boxCols)) {
      setConflictKey(`${r}-${c}`);
      window.setTimeout(() => setConflictKey(null), 500);
      return;
    }

    const nextGrid = activeGrid.map((row, ri) =>
      row.map((cell, ci) => (ri === r && ci === c ? value : cell)),
    );
    setGrid(nextGrid);
    setConflictKey(null);

    if (isSudokuComplete(nextGrid, puzzle.boxRows, puzzle.boxCols)) {
      setRoundSolved(true);
      setSelected(null);
      window.setTimeout(() => {
        if (roundIdx + 1 >= totalRounds) {
          setDone(true);
        } else {
          const nextIdx = roundIdx + 1;
          setRoundIdx(nextIdx);
          loadRound(puzzles, nextIdx);
        }
      }, 950);
    } else if (value !== null) {
      setSelected(findFirstEmptyCell(nextGrid));
    }
  };

  const activeSymbols = SUDOKU_SYMBOLS.slice(0, puzzle.size);

  return (
    <MiniGameShell
      title={t("minigames.games.heldenSudoku.title", "Helden-Sudoku")}
      accent="indigo"
      icon={<Grid3x3 className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={resetAll}
      roundIdx={roundIdx}
      totalRounds={totalRounds}
      roundSolved={roundSolved}
      done={done}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.heldenSudoku.doneTitle", "Sudoku-Profi!")}
      doneSubtitle={t(
        "minigames.games.heldenSudoku.doneSubtitle",
        "Jede Reihe, Spalte und Box hat perfekt gepasst!",
      )}
      onBack={onBack}
      onRestart={() => resetAll(level)}
    >
      <div className="text-center mb-3">
        <h2
          className={`text-lg sm:text-xl font-bold ${MINIGAME_SURFACES.heading}`}
          style={{ fontFamily: "Fredoka, sans-serif" }}
        >
          {conflictKey
            ? t("minigames.games.heldenSudoku.conflictHint", "Dieses Symbol ist in Reihe, Spalte oder Box schon da!")
            : t("minigames.games.heldenSudoku.prompt", "Jedes Symbol genau einmal pro Reihe, Spalte & Box!")}
        </h2>
      </div>

      {/* Sudoku Grid */}
      <div className="flex justify-center mb-4">
        <div
          className={`grid p-2.5 rounded-3xl border-2 ${MINIGAME_SURFACES.stage}`}
          style={{
            gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`,
            gap: puzzle.size === 6 ? "4px" : "6px",
          }}
        >
          {activeGrid.map((row, r) =>
            row.map((val, c) => {
              const isFixed = puzzle.initial[r][c] !== null;
              const isSelected = selected?.r === r && selected?.c === c;
              const isConflict = conflictKey === `${r}-${c}`;
              const sym = val ? SUDOKU_SYMBOLS[val - 1] : null;
              const Icon = sym?.Icon;
              const thickRight = (c + 1) % puzzle.boxCols === 0 && c < puzzle.size - 1;
              const thickBottom = (r + 1) % puzzle.boxRows === 0 && r < puzzle.size - 1;

              return (
                <motion.button
                  key={`${r}-${c}`}
                  type="button"
                  disabled={isFixed || roundSolved}
                  onClick={() => handleSelectCell(r, c)}
                  data-testid={`minigame-sudoku-cell-${r}-${c}`}
                  animate={
                    reducedMotion
                      ? undefined
                      : isConflict
                      ? { x: [0, -5, 5, -3, 3, 0] }
                      : { x: 0 }
                  }
                  transition={{ duration: 0.32 }}
                  className={`relative rounded-xl border-2 flex items-center justify-center transition-all ${
                    puzzle.size === 6 ? "h-11 w-11 sm:h-12 sm:w-12" : "h-14 w-14 sm:h-16 sm:w-16"
                  } ${thickRight ? "mr-1.5" : ""} ${thickBottom ? "mb-1.5" : ""} ${
                    isConflict
                      ? "bg-rose-500/20 border-rose-500 ring-2 ring-rose-400/60"
                      : isSelected
                      ? "bg-[#00C9E8]/15 border-[#00C9E8] ring-2 ring-[#00C9E8]/45 cursor-pointer"
                      : isFixed
                      ? "bg-[#E7F2FB] dark:bg-[#0E1E2E] border-[#C6DAEA] dark:border-[#263C52] cursor-default"
                      : "bg-white dark:bg-[#1A2C40] border-[#CFE0EE] dark:border-[#344D63] hover:border-[#00C9E8]/70 cursor-pointer"
                  }`}
                >
                  {Icon && sym ? (
                    <Icon
                      className={puzzle.size === 6 ? "h-5 w-5 sm:h-6 sm:w-6" : "h-7 w-7 sm:h-8 sm:w-8"}
                      style={{ color: sym.color }}
                    />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-slate-300 dark:bg-[#344D63]" />
                  )}
                </motion.button>
              );
            }),
          )}
        </div>
      </div>

      {/* Symbol Picker Bar */}
      <div className="flex items-center justify-center flex-wrap gap-2">
        {activeSymbols.map((sym) => {
          const Icon = sym.Icon;
          return (
            <motion.button
              key={sym.value}
              type="button"
              disabled={!selected || roundSolved}
              onClick={() => handlePlaceSymbol(sym.value)}
              data-testid={`minigame-sudoku-pick-${sym.value}`}
              whileTap={reducedMotion ? undefined : { scale: 0.92 }}
              className={`min-h-[52px] min-w-[52px] rounded-2xl border-2 flex items-center justify-center cursor-pointer transition-all disabled:opacity-40 ${MINIGAME_SURFACES.tile}`}
            >
              <Icon className="h-7 w-7" style={{ color: sym.color }} />
            </motion.button>
          );
        })}

        <motion.button
          type="button"
          disabled={!selected || roundSolved || (selected ? activeGrid[selected.r][selected.c] === null : true)}
          onClick={() => handlePlaceSymbol(null)}
          data-testid="minigame-sudoku-clear-cell"
          whileTap={reducedMotion ? undefined : { scale: 0.92 }}
          className={`min-h-[52px] min-w-[52px] rounded-2xl border-2 flex items-center justify-center cursor-pointer transition-all disabled:opacity-35 ${MINIGAME_SURFACES.secondaryBtn}`}
          aria-label={t("minigames.games.heldenSudoku.erase", "Feld leeren")}
        >
          <Eraser className="h-5 w-5" />
        </motion.button>
      </div>
    </MiniGameShell>
  );
}
