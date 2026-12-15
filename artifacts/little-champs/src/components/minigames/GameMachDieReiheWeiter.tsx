import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Shapes, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";

type ShapeKind = "circle" | "star" | "leaf" | "diamond";
type TokenScale = "sm" | "lg";

export interface PatternToken {
  shape: ShapeKind;
  color: string;
  scale?: TokenScale;
}

const SHAPES: ShapeKind[] = ["leaf", "star", "circle", "diamond"];
const COLORS = ["#22c55e", "#f59e0b", "#3b82f6", "#ec4899", "#06b6d4"];

function TokenSvg({ token, size = 44 }: { token: PatternToken; size?: number }) {
  const effectiveSize = token.scale === "sm" ? Math.round(size * 0.62) : size;
  return (
    <svg width={effectiveSize} height={effectiveSize} viewBox="0 0 48 48" aria-hidden="true">
      {token.shape === "circle" && (
        <circle cx="24" cy="24" r="16" fill={token.color} stroke="#ffffff" strokeWidth="3" />
      )}
      {token.shape === "diamond" && (
        <polygon points="24,5 43,24 24,43 5,24" fill={token.color} stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
      )}
      {token.shape === "star" && (
        <polygon
          points="24,5 29.8,17.2 43,19 33.4,28.2 35.8,41.4 24,35 12.2,41.4 14.6,28.2 5,19 18.2,17.2"
          fill={token.color}
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {token.shape === "leaf" && (
        <path
          d="M10,36 C10,16 24,8 39,9 C39,24 31,38 11,38 Z"
          fill={token.color}
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export interface PatternRound {
  seq: PatternToken[];
  answer: PatternToken;
  options: PatternToken[];
}

function sameToken(a: PatternToken, b: PatternToken): boolean {
  return a.shape === b.shape && a.color === b.color && (a.scale ?? "lg") === (b.scale ?? "lg");
}

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Progressive pattern difficulty:
 * - Easy:   ABAB -> A (3 options)
 * - Medium: Former Hard — Shape alternates (ABABA -> B) while Color cycles (0,1,2,0,1 -> 2) (3 options)
 * - Hard:   3 simultaneous rules — Shape (3-cycle), Color (2-cycle), AND Size (small/large 3-cycle) with 4 close options
 */
export function generatePatternRounds(level: MinigameDifficulty, count: number): PatternRound[] {
  return Array.from({ length: count }).map((_, roundNum) => {
    const shapes = shuffle(SHAPES);
    const colors = shuffle(COLORS);

    let seq: PatternToken[];
    let answer: PatternToken;
    let distractors: PatternToken[];

    if (level === "easy") {
      // ABAB -> A
      const a: PatternToken = { shape: shapes[0], color: colors[0] };
      const b: PatternToken = { shape: shapes[1], color: colors[1] };
      const c: PatternToken = { shape: shapes[2], color: colors[2] };
      seq = [a, b, a, b];
      answer = a;
      distractors = [b, c];
    } else if (level === "medium") {
      // Former Level 3: Shape alternates ABABA -> B, Color cycles 0,1,2,0,1 -> 2
      seq = [0, 1, 2, 3, 4].map((i) => ({
        shape: shapes[i % 2],
        color: colors[i % 3],
      }));
      answer = { shape: shapes[1], color: colors[2] };
      distractors = [
        { shape: shapes[0], color: colors[2] },
        { shape: shapes[1], color: colors[0] },
      ];
    } else {
      // Hard: Shape (3-cycle) + Color (2-cycle) + Size (small/small/large or large/small/small 3-cycle)
      const sizeCycle: TokenScale[] =
        roundNum % 2 === 0 ? ["sm", "lg", "sm"] : ["sm", "sm", "lg"];
      seq = [0, 1, 2, 3, 4].map((i) => ({
        shape: shapes[i % 3],
        color: colors[i % 2],
        scale: sizeCycle[i % 3],
      }));
      const answerScale: TokenScale = sizeCycle[5 % 3];
      const wrongScale: TokenScale = answerScale === "sm" ? "lg" : "sm";
      answer = { shape: shapes[2], color: colors[1], scale: answerScale };
      distractors = [
        { shape: shapes[2], color: colors[1], scale: wrongScale }, // wrong size only
        { shape: shapes[2], color: colors[0], scale: answerScale }, // wrong color only
        { shape: shapes[0], color: colors[1], scale: answerScale }, // wrong shape only
      ];
    }

    return {
      seq,
      answer,
      options: shuffle([answer, ...distractors]),
    };
  });
}

interface GameMachDieReiheWeiterProps {
  heroAvatarUrl?: string;
  onBack: () => void;
}

export function GameMachDieReiheWeiter({ heroAvatarUrl, onBack }: GameMachDieReiheWeiterProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const totalRounds = 5;

  const [level, setLevel] = useState<MinigameDifficulty>("easy");
  const [sessionId, setSessionId] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const rounds = useMemo(() => generatePatternRounds(level, totalRounds), [level, sessionId]);
  const current = rounds[roundIdx];

  const restart = (nextLevel: MinigameDifficulty = level) => {
    setLevel(nextLevel);
    setSessionId((s) => s + 1);
    setRoundIdx(0);
    setSolved(false);
    setWrongIdx(null);
    setDone(false);
  };

  const handlePick = (opt: PatternToken, idx: number) => {
    if (solved || done) return;
    if (sameToken(opt, current.answer)) {
      setSolved(true);
      setWrongIdx(null);
      setTimeout(() => {
        if (roundIdx + 1 >= totalRounds) {
          setDone(true);
        } else {
          setRoundIdx((r) => r + 1);
          setSolved(false);
        }
      }, 980);
    } else {
      setWrongIdx(idx);
      setTimeout(() => setWrongIdx(null), 450);
    }
  };

  return (
    <MiniGameShell
      title={t("minigames.games.reiheWeiter.title", "Mach die Reihe weiter")}
      accent="amber"
      icon={<Shapes className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={restart}
      roundIdx={roundIdx}
      totalRounds={totalRounds}
      roundSolved={solved}
      done={done}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.reiheWeiter.doneTitle", "Muster-Profi!")}
      doneSubtitle={t("minigames.games.reiheWeiter.doneSubtitle", "Du hast alle 5 Muster richtig fortgesetzt.")}
      onBack={onBack}
      onRestart={() => restart()}
    >
      <div className="text-center mb-4">
        <div className="inline-flex items-center justify-center gap-2">
          <p className="text-lg font-bold text-[#0E2238] dark:text-[#F4F7FC]" style={{ fontFamily: "Fredoka, sans-serif" }}>
            {solved
              ? t("minigames.correct", "Genau richtig!")
              : t("minigames.games.reiheWeiter.prompt", "Was kommt als Nächstes?")}
          </p>
          {solved && <Sparkles className="h-5 w-5 text-[#FFC947] shrink-0" />}
        </div>
        <p className="text-xs font-semibold text-[#526A82] dark:text-[#A7B8CB] mt-0.5">
          {level === "easy"
            ? t("minigames.games.reiheWeiter.hintEasy", "Immer abwechselnd!")
            : level === "medium"
            ? t("minigames.games.reiheWeiter.hintHard", "Achte auf Form und Farbe!")
            : t("minigames.games.reiheWeiter.hintHardSize", "Achte auf Form, Farbe und Größe!")}
        </p>
      </div>

      {/* Animated Pattern Strip */}
      <div className="rounded-3xl bg-white/90 dark:bg-[#122234]/95 border-2 border-amber-300/80 dark:border-[#FFC947]/35 p-4 mb-5 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.55)]">
        <div className="grid grid-cols-3 gap-3">
          {current.seq.map((tok, i) => (
            <motion.div
              key={`${sessionId}-${roundIdx}-${i}`}
              initial={reducedMotion ? { opacity: 1 } : { scale: 0.65, opacity: 0 }}
              animate={
                solved && !reducedMotion
                  ? { scale: [1, 1.08, 1], y: [0, -5, 0] }
                  : { scale: 1, opacity: 1, y: 0 }
              }
              transition={{
                delay: solved ? i * 0.05 : i * 0.07,
                type: "spring",
                stiffness: 260,
                damping: 18,
              }}
              className="h-20 rounded-2xl bg-[#F4F9FD] dark:bg-[#1A2C40] border border-[#CFE0EE] dark:border-[#344D63] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
            >
              <TokenSvg token={tok} size={44} />
            </motion.div>
          ))}

          {/* Missing Slot */}
          <div
            className={`h-20 rounded-2xl border-2 flex items-center justify-center ${
              solved
                ? "bg-emerald-50 dark:bg-[#24DBA0]/15 border-[#24DBA0] shadow-[0_0_18px_rgba(36,219,160,0.35)]"
                : "bg-amber-50/80 dark:bg-[#FFC947]/10 border-dashed border-[#FFC947]"
            }`}
          >
            {solved ? (
              <motion.div
                initial={reducedMotion ? undefined : { scale: 0.4, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 320, damping: 16 }}
              >
                <TokenSvg token={current.answer} size={44} />
              </motion.div>
            ) : (
              <motion.span
                animate={reducedMotion ? undefined : { scale: [1, 1.15, 1] }}
                transition={{ repeat: Infinity, duration: 1.6 }}
                className="text-2xl font-bold text-amber-600 dark:text-[#FFC947]"
                style={{ fontFamily: "Fredoka, sans-serif" }}
              >
                ?
              </motion.span>
            )}
          </div>
        </div>
      </div>

      {/* Answer Cards */}
      <div className="mt-auto">
        <p className="text-xs font-bold text-[#526A82] dark:text-[#A7B8CB] mb-2.5 text-center">
          {t("minigames.games.reiheWeiter.pickHint", "Tippe auf das passende Teil:")}
        </p>
        <div className={`grid gap-2.5 ${current.options.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
          {current.options.map((opt, idx) => {
            const isWrong = wrongIdx === idx;
            const isRight = solved && sameToken(opt, current.answer);
            return (
              <motion.button
                key={idx}
                type="button"
                whileTap={!reducedMotion ? { scale: 0.92 } : undefined}
                animate={isWrong && !reducedMotion ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                transition={{ duration: 0.35 }}
                onClick={() => handlePick(opt, idx)}
                data-testid={`minigame-reihe-option-${idx}`}
                className={`h-24 rounded-2xl border-2 flex items-center justify-center cursor-pointer transition-all ${
                  isRight
                    ? "bg-emerald-50 dark:bg-[#24DBA0]/20 border-[#24DBA0] shadow-[0_0_18px_rgba(36,219,160,0.4)]"
                    : isWrong
                    ? "bg-rose-50 dark:bg-rose-500/20 border-rose-400"
                    : "bg-white dark:bg-[#1A2C40] border-[#CFE0EE] dark:border-[#344D63] hover:border-[#FFC947] shadow-xs"
                }`}
              >
                <TokenSvg token={opt} size={46} />
              </motion.button>
            );
          })}
        </div>
      </div>
    </MiniGameShell>
  );
}
