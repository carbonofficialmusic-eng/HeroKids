import React, { useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { RotateCcw, Waypoints } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";

interface CellPos {
  r: number;
  c: number;
}

interface FlowPair {
  colorId: string;
  stroke: string;
  fillBg: string;
  start: CellPos;
  end: CellPos;
}

export interface FlowPuzzle {
  size: number;
  pairs: FlowPair[];
}

const PALETTE = [
  { colorId: "sky", stroke: "#0ea5e9", fillBg: "bg-sky-500/15" },
  { colorId: "amber", stroke: "#f59e0b", fillBg: "bg-amber-500/15" },
  { colorId: "rose", stroke: "#f43f5e", fillBg: "bg-rose-500/15" },
  { colorId: "emerald", stroke: "#10b981", fillBg: "bg-emerald-500/15" },
  { colorId: "violet", stroke: "#8b5cf6", fillBg: "bg-violet-500/15" },
] as const;

function makePairs(coords: Array<[[number, number], [number, number]]>): FlowPair[] {
  return coords.map(([[r1, c1], [r2, c2]], i) => ({
    ...PALETTE[i],
    start: { r: r1, c: c1 },
    end: { r: r2, c: c2 },
  }));
}

/**
 * Hand-verified, 100% solvable non-crossing puzzles per difficulty level.
 */
export function buildFlowPuzzles(level: MinigameDifficulty): FlowPuzzle[] {
  if (level === "easy") {
    return [
      { size: 4, pairs: makePairs([[[0, 0], [0, 3]], [[1, 0], [2, 2]], [[3, 0], [3, 3]]]) },
      { size: 4, pairs: makePairs([[[0, 0], [3, 0]], [[0, 1], [2, 2]], [[0, 3], [3, 3]]]) },
      { size: 4, pairs: makePairs([[[0, 0], [2, 0]], [[0, 2], [3, 1]], [[1, 3], [3, 3]]]) },
      { size: 4, pairs: makePairs([[[0, 0], [1, 3]], [[1, 0], [2, 2]], [[2, 0], [3, 3]]]) },
      { size: 4, pairs: makePairs([[[0, 3], [3, 2]], [[0, 0], [2, 1]], [[0, 2], [2, 2]]]) },
    ];
  }
  if (level === "medium") {
    return [
      { size: 5, pairs: makePairs([[[0, 0], [0, 4]], [[1, 0], [3, 1]], [[1, 2], [3, 3]], [[4, 0], [4, 4]]]) },
      { size: 5, pairs: makePairs([[[0, 0], [4, 0]], [[0, 1], [2, 2]], [[0, 4], [4, 4]], [[3, 1], [3, 3]]]) },
      { size: 5, pairs: makePairs([[[0, 0], [2, 4]], [[1, 0], [1, 3]], [[2, 0], [4, 1]], [[2, 2], [4, 4]]]) },
      { size: 5, pairs: makePairs([[[0, 1], [3, 0]], [[0, 2], [2, 3]], [[1, 1], [3, 2]], [[0, 4], [4, 2]]]) },
      { size: 5, pairs: makePairs([[[0, 0], [1, 4]], [[1, 0], [3, 2]], [[2, 0], [4, 3]], [[2, 3], [4, 4]]]) },
    ];
  }
  return [
    { size: 5, pairs: makePairs([[[0, 0], [1, 4]], [[1, 0], [2, 3]], [[2, 0], [3, 2]], [[3, 0], [4, 3]], [[2, 4], [4, 4]]]) },
    { size: 5, pairs: makePairs([[[0, 0], [4, 0]], [[0, 1], [3, 1]], [[0, 2], [2, 3]], [[0, 3], [3, 4]], [[4, 1], [4, 4]]]) },
    { size: 5, pairs: makePairs([[[0, 0], [2, 0]], [[0, 1], [1, 4]], [[1, 1], [2, 3]], [[3, 0], [4, 2]], [[2, 4], [4, 3]]]) },
    { size: 5, pairs: makePairs([[[0, 4], [0, 0]], [[1, 0], [3, 0]], [[1, 1], [3, 2]], [[1, 3], [3, 4]], [[4, 0], [4, 4]]]) },
    { size: 5, pairs: makePairs([[[0, 0], [3, 0]], [[0, 1], [0, 4]], [[1, 1], [2, 3]], [[1, 4], [4, 3]], [[4, 0], [3, 2]]]) },
  ];
}

const samePos = (a: CellPos, b: CellPos) => a.r === b.r && a.c === b.c;
const isAdjacent = (a: CellPos, b: CellPos) =>
  Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;

function isPairConnected(pair: FlowPair, path: CellPos[] | undefined): boolean {
  if (!path || path.length < 2) return false;
  const first = path[0];
  const last = path[path.length - 1];
  return (
    (samePos(first, pair.start) && samePos(last, pair.end)) ||
    (samePos(first, pair.end) && samePos(last, pair.start))
  );
}

export function GameFarbVerbindung({
  heroAvatarUrl,
  onBack,
}: {
  heroAvatarUrl?: string;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [level, setLevel] = useState<MinigameDifficulty>("easy");
  const puzzles = useMemo(() => buildFlowPuzzles(level), [level]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [paths, setPaths] = useState<Record<string, CellPos[]>>({});
  const [activeColor, setActiveColor] = useState<string | null>(null);
  const [roundSolved, setRoundSolved] = useState(false);
  const [done, setDone] = useState(false);
  const draggingRef = useRef(false);

  const puzzle = puzzles[roundIdx];

  const connectedCount = puzzle.pairs.filter((p) => isPairConnected(p, paths[p.colorId])).length;

  const resetAll = (nextLevel: MinigameDifficulty) => {
    setLevel(nextLevel);
    setRoundIdx(0);
    setPaths({});
    setActiveColor(null);
    setRoundSolved(false);
    setDone(false);
    draggingRef.current = false;
  };

  const getEndpointPair = (pos: CellPos): FlowPair | undefined =>
    puzzle.pairs.find((p) => samePos(p.start, pos) || samePos(p.end, pos));

  const checkSolved = (nextPaths: Record<string, CellPos[]>) => {
    const allConnected = puzzle.pairs.every((p) => isPairConnected(p, nextPaths[p.colorId]));
    if (allConnected) {
      setRoundSolved(true);
      setActiveColor(null);
      draggingRef.current = false;
      window.setTimeout(() => {
        if (roundIdx + 1 >= puzzles.length) {
          setDone(true);
        } else {
          setRoundIdx((r) => r + 1);
          setPaths({});
          setRoundSolved(false);
        }
      }, 950);
    }
  };

  const stepIntoCell = (pos: CellPos, colorId: string) => {
    if (roundSolved) return;
    const pair = puzzle.pairs.find((p) => p.colorId === colorId);
    if (!pair) return;

    // Cannot enter another color's endpoint
    const endpointOwner = getEndpointPair(pos);
    if (endpointOwner && endpointOwner.colorId !== colorId) return;

    setPaths((prev) => {
      const current = prev[colorId] ?? [];
      if (current.length === 0) return prev;
      const tail = current[current.length - 1];
      if (samePos(tail, pos)) return prev;

      // Backtrack if stepping onto an earlier cell in our own path
      const existingIdx = current.findIndex((c) => samePos(c, pos));
      if (existingIdx >= 0) {
        const trimmed = current.slice(0, existingIdx + 1);
        return { ...prev, [colorId]: trimmed };
      }

      // Already connected at both endpoints? Stop extending unless backtracking
      if (isPairConnected(pair, current)) return prev;

      if (!isAdjacent(tail, pos)) return prev;

      // Trim any other color's path that occupies this cell
      const nextPaths: Record<string, CellPos[]> = { ...prev };
      for (const other of puzzle.pairs) {
        if (other.colorId === colorId) continue;
        const otherPath = nextPaths[other.colorId];
        if (!otherPath) continue;
        const cutIdx = otherPath.findIndex((c) => samePos(c, pos));
        if (cutIdx >= 0) {
          nextPaths[other.colorId] = otherPath.slice(0, cutIdx);
        }
      }

      nextPaths[colorId] = [...current, pos];
      checkSolved(nextPaths);
      return nextPaths;
    });
  };

  const handleCellPointerDown = (pos: CellPos) => {
    if (roundSolved) return;
    const endpoint = getEndpointPair(pos);
    if (endpoint) {
      // If tapping the opposite endpoint while already adjacent in activeColor, complete it!
      if (activeColor === endpoint.colorId) {
        const cur = paths[endpoint.colorId] ?? [];
        if (cur.length > 0 && isAdjacent(cur[cur.length - 1], pos) && !samePos(cur[0], pos)) {
          stepIntoCell(pos, endpoint.colorId);
          return;
        }
      }
      draggingRef.current = true;
      setActiveColor(endpoint.colorId);
      setPaths((prev) => ({ ...prev, [endpoint.colorId]: [pos] }));
      return;
    }

    // Check if tapping a cell already on a path -> resume from there
    for (const pair of puzzle.pairs) {
      const p = paths[pair.colorId];
      if (!p) continue;
      const idx = p.findIndex((c) => samePos(c, pos));
      if (idx >= 0) {
        draggingRef.current = true;
        setActiveColor(pair.colorId);
        setPaths((prev) => ({ ...prev, [pair.colorId]: p.slice(0, idx + 1) }));
        return;
      }
    }

    // Tap-to-step fallback: if a color is active and this cell is adjacent to its tip, step into it!
    if (activeColor) {
      draggingRef.current = true;
      stepIntoCell(pos, activeColor);
    }
  };

  const handleGridPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || !activeColor || roundSolved) return;
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const cellAttr = el?.closest<HTMLElement>("[data-flow-cell]")?.dataset.flowCell;
    if (!cellAttr) return;
    const [rStr, cStr] = cellAttr.split("-");
    const r = Number(rStr);
    const c = Number(cStr);
    if (Number.isFinite(r) && Number.isFinite(c)) {
      stepIntoCell({ r, c }, activeColor);
    }
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const cellPercent = 100 / puzzle.size;

  return (
    <MiniGameShell
      title={t("minigames.games.farbVerbindung.title", "Farb-Verbindung")}
      accent="amber"
      icon={<Waypoints className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={resetAll}
      roundIdx={roundIdx}
      totalRounds={puzzles.length}
      roundSolved={roundSolved}
      done={done}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.farbVerbindung.doneTitle", "Alles verbunden!")}
      doneSubtitle={t("minigames.games.farbVerbindung.doneSubtitle", "Du hast alle Farb-Leitungen ohne Kreuzung verbunden.")}
      onBack={onBack}
      onRestart={() => resetAll(level)}
    >
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-card border border-border px-4 py-2.5 mb-4 shadow-xs">
        <p className="text-sm font-bold text-foreground" style={{ fontFamily: "Fredoka, sans-serif" }}>
          {t("minigames.games.farbVerbindung.prompt", "Verbinde gleiche Farben!")}
        </p>
        <span className="rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-100 px-2.5 py-0.5 text-xs font-bold whitespace-nowrap">
          {connectedCount}/{puzzle.pairs.length}
        </span>
      </div>

      {/* Interactive Flow Board */}
      <div className="flex items-center justify-center my-auto py-2">
        <div
          onPointerMove={handleGridPointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="relative w-full max-w-[320px] aspect-square rounded-3xl bg-card border-2 border-border p-2.5 shadow-sm touch-none select-none"
        >
          {/* SVG Pipe Overlay */}
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-2.5 w-[calc(100%-20px)] h-[calc(100%-20px)] z-10"
          >
            {puzzle.pairs.map((pair) => {
              const path = paths[pair.colorId];
              if (!path || path.length < 2) return null;
              const points = path
                .map((p) => `${(p.c + 0.5) * cellPercent},${(p.r + 0.5) * cellPercent}`)
                .join(" ");
              const connected = isPairConnected(pair, path);
              return (
                <polyline
                  key={pair.colorId}
                  points={points}
                  fill="none"
                  stroke={pair.stroke}
                  strokeWidth={connected ? 5.6 : 4.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={connected ? 0.96 : 0.85}
                />
              );
            })}
          </svg>

          {/* Grid Cells */}
          <div
            className="grid h-full w-full gap-1 relative z-20"
            style={{
              gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${puzzle.size}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: puzzle.size }).map((_, r) =>
              Array.from({ length: puzzle.size }).map((__, c) => {
                const pos = { r, c };
                const endpoint = getEndpointPair(pos);
                const occupyingPair = puzzle.pairs.find((pair) =>
                  (paths[pair.colorId] ?? []).some((p) => samePos(p, pos)),
                );
                const isConnected =
                  endpoint && isPairConnected(endpoint, paths[endpoint.colorId]);

                return (
                  <div
                    key={`${r}-${c}`}
                    data-flow-cell={`${r}-${c}`}
                    data-testid={`minigame-flow-cell-${r}-${c}`}
                    onPointerDown={() => handleCellPointerDown(pos)}
                    className={`rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                      occupyingPair
                        ? `${occupyingPair.fillBg} border-border/50`
                        : "bg-muted/35 border-border/60"
                    }`}
                  >
                    {endpoint && (
                      <motion.div
                        animate={
                          reducedMotion
                            ? undefined
                            : isConnected
                            ? { scale: [1, 1.14, 1] }
                            : activeColor === endpoint.colorId
                            ? { scale: 1.1 }
                            : { scale: 1 }
                        }
                        transition={{ duration: 0.25 }}
                        className="h-7 w-7 sm:h-8 sm:w-8 rounded-full border-2 border-white shadow-md flex items-center justify-center"
                        style={{ backgroundColor: endpoint.stroke }}
                      >
                        <span className="h-2.5 w-2.5 rounded-full bg-white/80" />
                      </motion.div>
                    )}
                  </div>
                );
              }),
            )}
          </div>
        </div>
      </div>

      {/* Clear Current Board Button */}
      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={() => {
            setPaths({});
            setActiveColor(null);
          }}
          data-testid="button-flow-clear"
          className="inline-flex items-center gap-1.5 rounded-xl bg-muted px-4 py-2 text-xs font-bold text-foreground hover:bg-accent cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {t("minigames.games.farbVerbindung.clearBoard", "Feld leeren")}
        </button>
      </div>
    </MiniGameShell>
  );
}
