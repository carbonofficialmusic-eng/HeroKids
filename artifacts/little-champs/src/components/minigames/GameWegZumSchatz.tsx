import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Delete,
  KeyRound,
  Mountain,
  Play,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";

type Dir = "up" | "down" | "left" | "right";

interface Pos {
  r: number;
  c: number;
}

interface MazeRound {
  size: number;
  start: Pos;
  goal: Pos;
  keyPos?: Pos;
  obstacles: Pos[];
}

const SAME_POS = (a: Pos, b: Pos) => a.r === b.r && a.c === b.c;

function buildMazeRounds(level: MinigameDifficulty): MazeRound[] {
  if (level === "easy") {
    return [
      { size: 3, start: { r: 2, c: 0 }, goal: { r: 0, c: 2 }, obstacles: [] },
      { size: 3, start: { r: 2, c: 2 }, goal: { r: 0, c: 0 }, obstacles: [] },
      { size: 3, start: { r: 0, c: 0 }, goal: { r: 2, c: 2 }, obstacles: [] },
      { size: 3, start: { r: 2, c: 1 }, goal: { r: 0, c: 2 }, obstacles: [] },
      { size: 3, start: { r: 1, c: 0 }, goal: { r: 0, c: 2 }, obstacles: [] },
    ];
  }
  if (level === "medium") {
    return [
      { size: 4, start: { r: 3, c: 0 }, goal: { r: 0, c: 3 }, obstacles: [{ r: 2, c: 1 }, { r: 1, c: 2 }] },
      { size: 4, start: { r: 3, c: 3 }, goal: { r: 0, c: 0 }, obstacles: [{ r: 2, c: 2 }, { r: 1, c: 1 }] },
      { size: 4, start: { r: 0, c: 0 }, goal: { r: 3, c: 2 }, obstacles: [{ r: 1, c: 0 }, { r: 2, c: 2 }] },
      { size: 4, start: { r: 3, c: 1 }, goal: { r: 0, c: 3 }, obstacles: [{ r: 2, c: 1 }, { r: 1, c: 3 }] },
      { size: 4, start: { r: 2, c: 0 }, goal: { r: 0, c: 2 }, obstacles: [{ r: 1, c: 1 }, { r: 0, c: 1 }] },
    ];
  }
  // Hard: 5x5 with Key -> Chest + obstacles
  return [
    {
      size: 5,
      start: { r: 4, c: 0 },
      keyPos: { r: 2, c: 0 },
      goal: { r: 0, c: 4 },
      obstacles: [{ r: 3, c: 1 }, { r: 2, c: 2 }, { r: 1, c: 3 }],
    },
    {
      size: 5,
      start: { r: 4, c: 4 },
      keyPos: { r: 4, c: 1 },
      goal: { r: 0, c: 0 },
      obstacles: [{ r: 3, c: 2 }, { r: 2, c: 1 }, { r: 1, c: 2 }],
    },
    {
      size: 5,
      start: { r: 0, c: 0 },
      keyPos: { r: 0, c: 3 },
      goal: { r: 4, c: 4 },
      obstacles: [{ r: 1, c: 2 }, { r: 2, c: 3 }, { r: 3, c: 2 }],
    },
    {
      size: 5,
      start: { r: 4, c: 2 },
      keyPos: { r: 2, c: 4 },
      goal: { r: 0, c: 0 },
      obstacles: [{ r: 3, c: 3 }, { r: 1, c: 2 }, { r: 2, c: 1 }],
    },
    {
      size: 5,
      start: { r: 4, c: 0 },
      keyPos: { r: 1, c: 1 },
      goal: { r: 0, c: 4 },
      obstacles: [{ r: 3, c: 1 }, { r: 2, c: 2 }, { r: 0, c: 2 }],
    },
  ];
}

const DIR_DELTA: Record<Dir, Pos> = {
  up: { r: -1, c: 0 },
  down: { r: 1, c: 0 },
  left: { r: 0, c: -1 },
  right: { r: 0, c: 1 },
};

const DIR_ICON: Record<Dir, React.ComponentType<{ className?: string }>> = {
  up: ArrowUp,
  down: ArrowDown,
  left: ArrowLeft,
  right: ArrowRight,
};

export function GameWegZumSchatz({
  heroAvatarUrl,
  onBack,
}: {
  heroAvatarUrl?: string;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [level, setLevel] = useState<MinigameDifficulty>("easy");
  const rounds = useMemo(() => buildMazeRounds(level), [level]);

  const [roundIdx, setRoundIdx] = useState(0);
  const round = rounds[roundIdx];

  const [program, setProgram] = useState<Dir[]>([]);
  const [heroPos, setHeroPos] = useState<Pos>(round.start);
  const [hasKey, setHasKey] = useState(false);
  const [running, setRunning] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [bumped, setBumped] = useState(false);
  const [roundSolved, setRoundSolved] = useState(false);
  const [done, setDone] = useState(false);

  const resetRoundState = (targetRound: MazeRound) => {
    setProgram([]);
    setHeroPos(targetRound.start);
    setHasKey(false);
    setRunning(false);
    setActiveStepIdx(null);
    setBumped(false);
    setRoundSolved(false);
  };

  const resetAll = (nextLevel: MinigameDifficulty) => {
    const nextRounds = buildMazeRounds(nextLevel);
    setLevel(nextLevel);
    setRoundIdx(0);
    setDone(false);
    resetRoundState(nextRounds[0]);
  };

  const addDir = (dir: Dir) => {
    if (running || roundSolved || program.length >= 12) return;
    setProgram((prev) => [...prev, dir]);
  };

  const runProgram = () => {
    if (running || roundSolved || program.length === 0) return;
    setRunning(true);
    setBumped(false);
    setHeroPos(round.start);
    setHasKey(false);

    let pos = { ...round.start };
    let collectedKey = false;
    let failed = false;

    const steps: { pos: Pos; key: boolean; bump: boolean; stepIdx: number }[] = [];

    for (let i = 0; i < program.length; i++) {
      const d = DIR_DELTA[program[i]];
      const next = { r: pos.r + d.r, c: pos.c + d.c };
      const outOfBounds =
        next.r < 0 || next.r >= round.size || next.c < 0 || next.c >= round.size;
      const hitObstacle = round.obstacles.some((o) => SAME_POS(o, next));

      if (outOfBounds || hitObstacle) {
        steps.push({ pos: { ...pos }, key: collectedKey, bump: true, stepIdx: i });
        failed = true;
        break;
      }

      pos = next;
      if (round.keyPos && SAME_POS(pos, round.keyPos)) {
        collectedKey = true;
      }
      steps.push({ pos: { ...pos }, key: collectedKey, bump: false, stepIdx: i });

      if (SAME_POS(pos, round.goal) && (!round.keyPos || collectedKey)) {
        break;
      }
    }

    const stepDelay = reducedMotion ? 160 : 320;
    steps.forEach((step, idx) => {
      window.setTimeout(() => {
        setActiveStepIdx(step.stepIdx);
        setHeroPos(step.pos);
        setHasKey(step.key);
        if (step.bump) setBumped(true);
      }, (idx + 1) * stepDelay);
    });

    window.setTimeout(() => {
      setActiveStepIdx(null);
      const lastPos = steps.length > 0 ? steps[steps.length - 1].pos : round.start;
      const lastKey = steps.length > 0 ? steps[steps.length - 1].key : false;
      const reachedGoal =
        !failed && SAME_POS(lastPos, round.goal) && (!round.keyPos || lastKey);

      if (reachedGoal) {
        setRoundSolved(true);
        setRunning(false);
        window.setTimeout(() => {
          if (roundIdx + 1 >= rounds.length) {
            setDone(true);
          } else {
            const nextIdx = roundIdx + 1;
            setRoundIdx(nextIdx);
            resetRoundState(rounds[nextIdx]);
          }
        }, 950);
      } else {
        setBumped(true);
        window.setTimeout(() => {
          setHeroPos(round.start);
          setHasKey(false);
          setBumped(false);
          setRunning(false);
        }, 550);
      }
    }, (steps.length + 1) * stepDelay + 120);
  };

  return (
    <MiniGameShell
      title={t("minigames.games.wegZumSchatz.title", "Weg zum Schatz")}
      accent="sky"
      icon={<Compass className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={resetAll}
      roundIdx={roundIdx}
      totalRounds={rounds.length}
      roundSolved={roundSolved}
      done={done}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.wegZumSchatz.doneTitle", "Schatz gefunden!")}
      doneSubtitle={t("minigames.games.wegZumSchatz.doneSubtitle", "Du hast jeden Weg perfekt vorausgeplant.")}
      onBack={onBack}
      onRestart={() => resetAll(level)}
    >
      <div className="text-center mb-3">
        <h2 className="text-lg font-bold text-foreground" style={{ fontFamily: "Fredoka, sans-serif" }}>
          {round.keyPos
            ? t("minigames.games.wegZumSchatz.promptWithKey", "Erst den Schlüssel, dann zum Schatz!")
            : t("minigames.games.wegZumSchatz.prompt", "Plane den Weg mit Pfeilen und drücke Los!")}
        </h2>
      </div>

      {/* Adventure Maze Grid */}
      <div className="flex justify-center mb-3">
        <div
          className="grid gap-1.5 p-3 rounded-3xl bg-white/90 dark:bg-[#122234]/95 border-2 border-cyan-300/80 dark:border-[#00C9E8]/35 shadow-[0_14px_32px_-14px_rgba(0,0,0,0.65)]"
          style={{ gridTemplateColumns: `repeat(${round.size}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: round.size }).map((_, r) =>
            Array.from({ length: round.size }).map((__, c) => {
              const cellPos = { r, c };
              const isHero = SAME_POS(heroPos, cellPos);
              const isGoal = SAME_POS(round.goal, cellPos);
              const isKey = Boolean(round.keyPos && SAME_POS(round.keyPos, cellPos) && !hasKey);
              const isObstacle = round.obstacles.some((o) => SAME_POS(o, cellPos));
              const cellSize = round.size === 3 ? "h-14 w-14" : round.size === 4 ? "h-12 w-12" : "h-10 w-10";

              return (
                <div
                  key={`${r}-${c}`}
                  className={`${cellSize} rounded-xl border flex items-center justify-center relative ${
                    isObstacle
                      ? "bg-slate-200 dark:bg-[#0A1724] border-slate-300 dark:border-[#253B50]"
                      : isGoal
                      ? "bg-amber-50 dark:bg-[#FFC947]/15 border-[#FFC947] shadow-[0_0_14px_rgba(255,201,71,0.3)]"
                      : "bg-[#EEF6FC] dark:bg-[#1A2C40] border-[#CFE0EE] dark:border-[#2D455C]"
                  }`}
                >
                  {isObstacle && <Mountain className="h-5 w-5 text-slate-500 dark:text-slate-400" />}
                  {isKey && <KeyRound className="h-5 w-5 text-[#FFC947] drop-shadow" />}
                  {isGoal && !isHero && (
                    <Trophy
                      className={`h-5 w-5 drop-shadow ${
                        round.keyPos && !hasKey ? "text-[#FFC947]/45" : "text-[#FFC947]"
                      }`}
                    />
                  )}
                  {isHero && (
                    <motion.div
                      layout={!reducedMotion}
                      animate={
                        reducedMotion
                          ? undefined
                          : bumped
                          ? { x: [0, -5, 5, -3, 3, 0] }
                          : { scale: [0.92, 1.08, 1] }
                      }
                      transition={{ duration: 0.25 }}
                      className="h-8 w-8 rounded-full bg-[#00C9E8] text-white flex items-center justify-center shadow-md overflow-hidden border-2 border-white"
                    >
                      {heroAvatarUrl ? (
                        <img src={heroAvatarUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                    </motion.div>
                  )}
                </div>
              );
            }),
          )}
        </div>
      </div>

      {/* Program Queue */}
      <div className="min-h-[44px] rounded-2xl bg-white/90 dark:bg-[#1A2C40] border border-[#CFE0EE] dark:border-[#344D63] px-2.5 py-2 flex items-center flex-wrap gap-1.5 mb-3">
        {program.length === 0 ? (
          <span className="text-xs font-semibold text-[#526A82] dark:text-[#A7B8CB] mx-auto">
            {t("minigames.games.wegZumSchatz.emptyQueue", "Tippe unten Pfeile an…")}
          </span>
        ) : (
          program.map((dir, i) => {
            const Icon = DIR_ICON[dir];
            const isActive = activeStepIdx === i;
            return (
              <div
                key={i}
                className={`h-7 w-7 rounded-lg flex items-center justify-center transition-colors ${
                  isActive
                    ? "bg-[#00C9E8] text-[#081522] scale-110 shadow-xs"
                    : "bg-cyan-500/15 text-cyan-800 dark:text-[#7CEEFF]"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
            );
          })
        )}
      </div>

      {/* Arrow Controls + Go */}
      <div className="grid grid-cols-4 gap-2 mb-2.5">
        {(["left", "up", "down", "right"] as Dir[]).map((dir) => {
          const Icon = DIR_ICON[dir];
          return (
            <button
              key={dir}
              type="button"
              disabled={running || roundSolved}
              onClick={() => addDir(dir)}
              data-testid={`button-schatz-dir-${dir}`}
              className="min-h-[48px] rounded-2xl bg-white dark:bg-[#1A2C40] border-2 border-[#CFE0EE] dark:border-[#344D63] py-3 flex items-center justify-center text-[#0E2238] dark:text-[#F4F7FC] hover:border-[#00C9E8] active:scale-95 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition cursor-pointer disabled:opacity-40"
            >
              <Icon className="h-5 w-5" />
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          disabled={running || program.length === 0}
          onClick={() => setProgram((prev) => prev.slice(0, -1))}
          data-testid="button-schatz-undo"
          className="min-h-[46px] rounded-2xl bg-white/90 dark:bg-[#1A2C40] border border-[#CFE0EE] dark:border-[#344D63] py-2.5 text-xs font-bold text-[#0E2238] dark:text-[#F4F7FC] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
        >
          <Delete className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={running || program.length === 0}
          onClick={() => {
            setProgram([]);
            setHeroPos(round.start);
            setHasKey(false);
          }}
          data-testid="button-schatz-clear"
          className="min-h-[46px] rounded-2xl bg-white/90 dark:bg-[#1A2C40] border border-[#CFE0EE] dark:border-[#344D63] py-2.5 text-xs font-bold text-[#0E2238] dark:text-[#F4F7FC] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
        >
          <Trash2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={running || roundSolved || program.length === 0}
          onClick={runProgram}
          data-testid="button-schatz-go"
          className="min-h-[46px] rounded-2xl bg-gradient-to-r from-[#00C9E8] to-[#00D9CD] text-[#081522] py-2.5 text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-[0_6px_18px_-4px_rgba(0,201,232,0.55)] cursor-pointer disabled:opacity-40"
          style={{ fontFamily: "Fredoka, sans-serif" }}
        >
          <Play className="h-4 w-4 fill-current" />
          {t("minigames.games.wegZumSchatz.go", "Los!")}
        </button>
      </div>
    </MiniGameShell>
  );
}
