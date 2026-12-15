import React, { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { RotateCcw, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";

interface PadDef {
  id: number;
  baseBg: string;
  litBg: string;
  ring: string;
  shape: "circle" | "star" | "triangle" | "diamond";
}

const PADS: PadDef[] = [
  {
    id: 0,
    baseBg: "bg-gradient-to-br from-[#0284C7]/75 to-[#0369A1]/85 border-sky-400/45 shadow-[inset_0_2px_0_rgba(255,255,255,0.25),0_8px_18px_-8px_rgba(0,0,0,0.5)]",
    litBg: "bg-gradient-to-br from-[#38BDF8] to-[#00C9E8] border-white shadow-[0_0_32px_rgba(0,201,232,0.95),inset_0_2px_0_rgba(255,255,255,0.6)]",
    ring: "ring-sky-300",
    shape: "circle",
  },
  {
    id: 1,
    baseBg: "bg-gradient-to-br from-[#D97706]/80 to-[#B45309]/85 border-amber-300/45 shadow-[inset_0_2px_0_rgba(255,255,255,0.25),0_8px_18px_-8px_rgba(0,0,0,0.5)]",
    litBg: "bg-gradient-to-br from-[#FFE07D] to-[#FFC947] border-white shadow-[0_0_32px_rgba(255,201,71,0.95),inset_0_2px_0_rgba(255,255,255,0.6)]",
    ring: "ring-amber-300",
    shape: "star",
  },
  {
    id: 2,
    baseBg: "bg-gradient-to-br from-[#059669]/75 to-[#047857]/85 border-emerald-400/45 shadow-[inset_0_2px_0_rgba(255,255,255,0.25),0_8px_18px_-8px_rgba(0,0,0,0.5)]",
    litBg: "bg-gradient-to-br from-[#5EEAD4] to-[#24DBA0] border-white shadow-[0_0_32px_rgba(36,219,160,0.95),inset_0_2px_0_rgba(255,255,255,0.6)]",
    ring: "ring-emerald-300",
    shape: "triangle",
  },
  {
    id: 3,
    baseBg: "bg-gradient-to-br from-[#DB2777]/75 to-[#BE185D]/85 border-pink-400/45 shadow-[inset_0_2px_0_rgba(255,255,255,0.25),0_8px_18px_-8px_rgba(0,0,0,0.5)]",
    litBg: "bg-gradient-to-br from-[#F9A8D4] to-[#F43F5E] border-white shadow-[0_0_32px_rgba(244,63,94,0.95),inset_0_2px_0_rgba(255,255,255,0.6)]",
    ring: "ring-rose-300",
    shape: "diamond",
  },
];

function PadShape({ shape }: { shape: PadDef["shape"] }) {
  if (shape === "circle") {
    return (
      <svg width="38" height="38" viewBox="0 0 40 40">
        <circle cx="20" cy="20" r="13" fill="white" fillOpacity="0.92" />
      </svg>
    );
  }
  if (shape === "triangle") {
    return (
      <svg width="38" height="38" viewBox="0 0 40 40">
        <polygon points="20,6 35,33 5,33" fill="white" fillOpacity="0.92" />
      </svg>
    );
  }
  if (shape === "diamond") {
    return (
      <svg width="38" height="38" viewBox="0 0 40 40">
        <polygon points="20,4 36,20 20,36 4,20" fill="white" fillOpacity="0.92" />
      </svg>
    );
  }
  return (
    <svg width="38" height="38" viewBox="0 0 40 40">
      <polygon
        points="20,4 24.8,14.5 36.2,15.8 27.6,23.5 30,35 20,29 10,35 12.4,23.5 3.8,15.8 15.2,14.5"
        fill="white"
        fillOpacity="0.92"
      />
    </svg>
  );
}

function buildSequences(level: MinigameDifficulty): number[][] {
  const lengths =
    level === "easy"
      ? [3, 3, 3, 4, 4]
      : level === "medium"
      ? [4, 4, 5, 5, 5]
      : [5, 5, 6, 6, 6];

  return lengths.map((len) => {
    const seq: number[] = [];
    for (let i = 0; i < len; i++) {
      let next = Math.floor(Math.random() * 4);
      // Avoid 3 identical pads in a row for nicer rhythm
      if (i >= 2 && seq[i - 1] === next && seq[i - 2] === next) {
        next = (next + 1) % 4;
      }
      seq.push(next);
    }
    return seq;
  });
}

export function GameLeuchtfolge({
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
  const sequences = useMemo(() => buildSequences(level), [level, seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [phase, setPhase] = useState<"showing" | "input">("showing");
  const [replayNonce, setReplayNonce] = useState(0);
  const [litPad, setLitPad] = useState<number | null>(null);
  const [inputIdx, setInputIdx] = useState(0);
  const [wrongPad, setWrongPad] = useState<number | null>(null);
  const [roundSolved, setRoundSolved] = useState(false);
  const [done, setDone] = useState(false);

  const sequence = sequences[roundIdx];
  const stepMs = level === "hard" ? 560 : level === "medium" ? 680 : 780;

  useEffect(() => {
    if (done || roundSolved || phase !== "showing") return;
    let cancelled = false;
    const timers: number[] = [];

    sequence.forEach((padId, idx) => {
      const onTimer = window.setTimeout(() => {
        if (!cancelled) setLitPad(padId);
      }, 350 + idx * stepMs);
      const offTimer = window.setTimeout(() => {
        if (!cancelled) setLitPad(null);
      }, 350 + idx * stepMs + Math.round(stepMs * 0.62));
      timers.push(onTimer, offTimer);
    });

    const endTimer = window.setTimeout(() => {
      if (!cancelled) {
        setLitPad(null);
        setPhase("input");
      }
    }, 350 + sequence.length * stepMs + 140);
    timers.push(endTimer);

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [roundIdx, phase, replayNonce, done, roundSolved, sequence, stepMs]);

  const resetAll = (nextLevel: MinigameDifficulty) => {
    setLevel(nextLevel);
    setSeed((s) => s + 1);
    setRoundIdx(0);
    setPhase("showing");
    setReplayNonce((n) => n + 1);
    setLitPad(null);
    setInputIdx(0);
    setWrongPad(null);
    setRoundSolved(false);
    setDone(false);
  };

  const handlePadTap = (padId: number) => {
    if (phase !== "input" || roundSolved) return;

    setLitPad(padId);
    window.setTimeout(() => setLitPad((cur) => (cur === padId ? null : cur)), 240);

    if (sequence[inputIdx] === padId) {
      const nextIdx = inputIdx + 1;
      setInputIdx(nextIdx);
      if (nextIdx >= sequence.length) {
        setRoundSolved(true);
        window.setTimeout(() => {
          if (roundIdx + 1 >= sequences.length) {
            setDone(true);
          } else {
            setRoundIdx((r) => r + 1);
            setInputIdx(0);
            setRoundSolved(false);
            setPhase("showing");
            setReplayNonce((n) => n + 1);
          }
        }, 950);
      }
    } else {
      setWrongPad(padId);
      setInputIdx(0);
      window.setTimeout(() => {
        setWrongPad(null);
        setPhase("showing");
        setReplayNonce((n) => n + 1);
      }, 650);
    }
  };

  return (
    <MiniGameShell
      title={t("minigames.games.leuchtfolge.title", "Leuchtfolge merken")}
      accent="rose"
      icon={<Sparkles className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={resetAll}
      roundIdx={roundIdx}
      totalRounds={sequences.length}
      roundSolved={roundSolved}
      done={done}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.leuchtfolge.doneTitle", "Super gemerkt!")}
      doneSubtitle={t("minigames.games.leuchtfolge.doneSubtitle", "Du hast alle Leuchtfolgen fehlerfrei nachgespielt.")}
      onBack={onBack}
      onRestart={() => resetAll(level)}
    >
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold text-foreground" style={{ fontFamily: "Fredoka, sans-serif" }}>
          {phase === "showing"
            ? t("minigames.games.leuchtfolge.watchPrompt", "Schau genau hin…")
            : t("minigames.games.leuchtfolge.repeatPrompt", "Jetzt bist du dran! Tippe nach.")}
        </h2>
        <div className="mt-2 flex items-center justify-center gap-1.5">
          {sequence.map((_, i) => (
            <div
              key={i}
              className={`h-2.5 w-2.5 rounded-full transition-colors ${
                i < inputIdx || roundSolved
                  ? "bg-rose-500"
                  : "bg-muted"
              }`}
            />
          ))}
        </div>
      </div>

      {/* 2x2 Glowing Pads */}
      <div className="grid grid-cols-2 gap-4 my-auto py-2">
        {PADS.map((pad) => {
          const isLit = litPad === pad.id || roundSolved;
          const isWrong = wrongPad === pad.id;
          return (
            <motion.button
              key={pad.id}
              type="button"
              disabled={phase !== "input" || roundSolved}
              onClick={() => handlePadTap(pad.id)}
              data-testid={`minigame-leuchtfolge-pad-${pad.id}`}
              animate={
                reducedMotion
                  ? undefined
                  : isWrong
                  ? { x: [0, -8, 8, -5, 5, 0] }
                  : isLit
                  ? { scale: 1.06 }
                  : { scale: 1, x: 0 }
              }
              whileTap={phase === "input" && !reducedMotion ? { scale: 0.94 } : undefined}
              className={`aspect-square rounded-3xl border-4 flex items-center justify-center transition-all cursor-pointer disabled:cursor-default ${
                isLit ? pad.litBg : pad.baseBg
              }`}
            >
              <PadShape shape={pad.shape} />
            </motion.button>
          );
        })}
      </div>

      {/* Replay button */}
      <div className="mt-4 flex justify-center">
        <button
          type="button"
          disabled={phase !== "input" || roundSolved}
          onClick={() => {
            setInputIdx(0);
            setPhase("showing");
            setReplayNonce((n) => n + 1);
          }}
          data-testid="button-leuchtfolge-replay"
          className="inline-flex items-center gap-1.5 min-h-[42px] rounded-full bg-white/90 dark:bg-[#1A2C40] border border-[#CFE0EE] dark:border-[#344D63] px-4 py-2 text-xs font-bold text-[#0E2238] dark:text-[#F4F7FC] hover:border-rose-400 disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {t("minigames.games.leuchtfolge.replay", "Nochmal ansehen")}
        </button>
      </div>
    </MiniGameShell>
  );
}
