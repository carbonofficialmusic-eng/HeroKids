import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Calculator, Sparkles, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";

interface SumPuzzle {
  target: number;
  cards: number[];
  dots: boolean;
}

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateSumPuzzles(level: MinigameDifficulty, count: number): SumPuzzle[] {
  const presets: Record<MinigameDifficulty, SumPuzzle[]> = {
    easy: [
      { target: 7, cards: [2, 4, 5, 1], dots: true },
      { target: 6, cards: [3, 2, 4, 5], dots: true },
      { target: 8, cards: [5, 3, 2, 4], dots: true },
      { target: 5, cards: [1, 4, 2, 5], dots: true },
      { target: 9, cards: [6, 3, 2, 5], dots: true },
      { target: 7, cards: [3, 4, 1, 5], dots: true },
    ],
    medium: [
      { target: 11, cards: [4, 7, 5, 3], dots: false },
      { target: 13, cards: [6, 8, 5, 9], dots: false },
      { target: 12, cards: [7, 5, 8, 3], dots: false },
      { target: 14, cards: [9, 5, 6, 7], dots: false },
      { target: 10, cards: [4, 6, 3, 8], dots: false },
      { target: 15, cards: [8, 7, 6, 4], dots: false },
    ],
    hard: [
      { target: 19, cards: [7, 12, 8, 13, 6, 11], dots: false },
      { target: 24, cards: [9, 15, 11, 14, 16, 8], dots: false },
      { target: 21, cards: [13, 8, 9, 14, 6, 12], dots: false },
      { target: 18, cards: [7, 11, 9, 12, 5, 10], dots: false },
      { target: 25, cards: [16, 9, 14, 12, 8, 13], dots: false },
      { target: 22, cards: [15, 7, 13, 10, 6, 11], dots: false },
    ],
  };

  return shuffle(presets[level])
    .slice(0, count)
    .map((p) => ({ ...p, cards: shuffle(p.cards) }));
}

function DotGrid({ count }: { count: number }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-[56px]">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className="h-3.5 w-3.5 rounded-full bg-amber-400 border border-amber-500 shadow-2xs"
        />
      ))}
    </div>
  );
}

interface GameGenauGenugProps {
  heroAvatarUrl?: string;
  onBack: () => void;
}

export function GameGenauGenug({ heroAvatarUrl, onBack }: GameGenauGenugProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const totalRounds = 5;

  const [level, setLevel] = useState<MinigameDifficulty>("easy");
  const [sessionId, setSessionId] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [status, setStatus] = useState<"idle" | "correct" | "wrong" | "done">("idle");

  const puzzles = useMemo(() => generateSumPuzzles(level, totalRounds), [level, sessionId]);
  const puzzle = puzzles[roundIdx];
  const currentSum = selected.reduce((sum, idx) => sum + puzzle.cards[idx], 0);

  const restart = (nextLevel: MinigameDifficulty = level) => {
    setLevel(nextLevel);
    setSessionId((s) => s + 1);
    setRoundIdx(0);
    setSelected([]);
    setStatus("idle");
  };

  const toggleCard = (idx: number) => {
    if (status === "correct" || status === "done") return;
    if (selected.includes(idx)) {
      setSelected(selected.filter((i) => i !== idx));
      setStatus("idle");
      return;
    }
    if (selected.length >= 2) return;

    const next = [...selected, idx];
    setSelected(next);

    if (next.length === 2) {
      const sum = puzzle.cards[next[0]] + puzzle.cards[next[1]];
      if (sum === puzzle.target) {
        setStatus("correct");
        setTimeout(() => {
          if (roundIdx + 1 >= totalRounds) {
            setStatus("done");
          } else {
            setRoundIdx((r) => r + 1);
            setSelected([]);
            setStatus("idle");
          }
        }, 1050);
      } else {
        setStatus("wrong");
        setTimeout(() => {
          setSelected([]);
          setStatus("idle");
        }, 780);
      }
    }
  };

  return (
    <MiniGameShell
      title={t("minigames.games.genauGenug.title", "Genau genug")}
      accent="emerald"
      icon={<Calculator className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={restart}
      roundIdx={roundIdx}
      totalRounds={totalRounds}
      roundSolved={status === "correct"}
      done={status === "done"}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.genauGenug.doneTitle", "Perfekt gerechnet!")}
      doneSubtitle={t("minigames.games.genauGenug.doneSubtitle", "Du hast alle 5 Zielzahlen genau getroffen.")}
      onBack={onBack}
      onRestart={() => restart()}
    >
      {/* Hero + Prominent Target Stage */}
      <div className="rounded-3xl bg-white/90 dark:bg-[#122234]/95 border-2 border-emerald-300/80 dark:border-[#24DBA0]/35 p-4 mb-5 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.55)]">
        <div className="flex items-center gap-3.5">
          {heroAvatarUrl && (
            <motion.img
              src={heroAvatarUrl}
              alt=""
              animate={
                status === "correct" && !reducedMotion
                  ? { y: [0, -14, 0], rotate: [0, -8, 8, 0] }
                  : { y: 0, rotate: 0 }
              }
              transition={{ duration: 0.55 }}
              className="h-20 w-20 object-contain shrink-0 drop-shadow-md"
            />
          )}
          <div className="flex-1 rounded-2xl bg-[#F4F9FD] dark:bg-[#1A2C40] border border-[#CFE0EE] dark:border-[#344D63] p-3">
            <p className="text-xs font-bold text-[#526A82] dark:text-[#A7B8CB]">
              {t("minigames.games.genauGenug.pickTwo", "Wähle genau 2 Karten:")}
            </p>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-2xl font-bold text-[#0E2238] dark:text-[#F4F7FC]" style={{ fontFamily: "Fredoka, sans-serif" }}>
                {t("minigames.games.genauGenug.target", "Ziel")}: {puzzle.target}
              </span>
              <motion.div
                animate={
                  status === "correct" && !reducedMotion
                    ? { scale: [1, 1.4, 1], rotate: [0, 20, -15, 0] }
                    : { scale: 1, rotate: 0 }
                }
                transition={{ duration: 0.5 }}
              >
                <Star className="h-6 w-6 fill-[#FFC947] text-[#F59E0B]" />
              </motion.div>
            </div>
          </div>
        </div>

        {/* Live Sum Bar */}
        <div className="mt-3.5 rounded-2xl bg-[#F4F9FD] dark:bg-[#1A2C40] border border-[#CFE0EE] dark:border-[#344D63] px-3.5 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-lg font-bold text-[#0E2238] dark:text-[#F4F7FC]" style={{ fontFamily: "Fredoka, sans-serif" }}>
            <span className="inline-flex h-8 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-[#24DBA0]/20 text-emerald-800 dark:text-[#6EEFC4]">
              {selected[0] !== undefined ? puzzle.cards[selected[0]] : "?"}
            </span>
            <span className="text-[#526A82] dark:text-[#A7B8CB]">+</span>
            <span className="inline-flex h-8 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-[#24DBA0]/20 text-emerald-800 dark:text-[#6EEFC4]">
              {selected[1] !== undefined ? puzzle.cards[selected[1]] : "?"}
            </span>
            <span className="text-[#526A82] dark:text-[#A7B8CB]">=</span>
            <motion.span
              key={currentSum}
              initial={reducedMotion ? undefined : { scale: 0.78 }}
              animate={{ scale: 1 }}
              className={`inline-flex h-8 min-w-[2.5rem] px-2 items-center justify-center rounded-xl ${
                status === "correct"
                  ? "bg-[#24DBA0] text-[#081522]"
                  : status === "wrong"
                  ? "bg-rose-100 dark:bg-rose-500/25 text-rose-700 dark:text-rose-200"
                  : "bg-[#DCEAF6] dark:bg-[#0B192B] text-[#0E2238] dark:text-[#F4F7FC]"
              }`}
            >
              {selected.length > 0 ? currentSum : "0"}
            </motion.span>
          </div>

          {status === "correct" ? (
            <Sparkles className="h-5 w-5 text-[#FFC947]" />
          ) : status === "wrong" ? (
            <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
              {t("minigames.tryAgain", "Nochmal!")}
            </span>
          ) : null}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="mt-auto">
        <div className={`grid gap-3 ${puzzle.cards.length <= 4 ? "grid-cols-2" : "grid-cols-3"}`}>
          {puzzle.cards.map((value, idx) => {
            const isPicked = selected.includes(idx);
            const isWrong = isPicked && status === "wrong";
            const isRight = isPicked && status === "correct";
            return (
              <motion.button
                key={idx}
                type="button"
                whileTap={!reducedMotion ? { scale: 0.93 } : undefined}
                animate={isWrong && !reducedMotion ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                transition={{ duration: 0.35 }}
                onClick={() => toggleCard(idx)}
                data-testid={`minigame-genau-card-${idx}`}
                className={`h-24 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  isRight
                    ? "bg-emerald-50 dark:bg-[#24DBA0]/20 border-[#24DBA0] shadow-[0_0_18px_rgba(36,219,160,0.4)]"
                    : isWrong
                    ? "bg-rose-50 dark:bg-rose-500/20 border-rose-400"
                    : isPicked
                    ? "bg-emerald-50/80 dark:bg-[#24DBA0]/15 border-[#24DBA0]/80 shadow-sm"
                    : "bg-white dark:bg-[#1A2C40] border-[#CFE0EE] dark:border-[#344D63] hover:border-[#24DBA0] shadow-xs"
                }`}
              >
                {puzzle.dots ? (
                  <>
                    <DotGrid count={value} />
                    <span className="text-[11px] font-bold text-[#526A82] dark:text-[#A7B8CB]">{value}</span>
                  </>
                ) : (
                  <span className="text-3xl font-bold text-[#0E2238] dark:text-[#F4F7FC]" style={{ fontFamily: "Fredoka, sans-serif" }}>
                    {value}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </MiniGameShell>
  );
}
