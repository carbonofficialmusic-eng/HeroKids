import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { RotateCcw, Sparkles, Trophy, Waypoints } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";
import { MINIGAME_SURFACES } from "./minigame-theme";

export type BridgeOp = "+" | "-" | "*";

export interface BridgeStone {
  id: string;
  op: BridgeOp;
  value: number;
}

export interface BridgeRound {
  target: number;
  maxStones: number;
  stones: BridgeStone[];
}

/**
 * Evaluates chosen bridge stones cleanly left-to-right starting from 0.
 * The first stone always sets the starting value (for `+`), then subsequent
 * `+`, `-`, or `*` stones transform the running total.
 */
export function evaluateBridgeStones(stones: readonly BridgeStone[]): number {
  return stones.reduce((acc, stone) => {
    if (stone.op === "+") return acc + stone.value;
    if (stone.op === "-") return acc - stone.value;
    return acc * stone.value;
  }, 0);
}

export function formatBridgeStone(stone: BridgeStone, isFirst: boolean): string {
  if (stone.op === "*") return `×${stone.value}`;
  if (stone.op === "-") return `−${stone.value}`;
  return isFirst ? `${stone.value}` : `+${stone.value}`;
}

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function generateBridgeRounds(level: MinigameDifficulty, count = 5): BridgeRound[] {
  return Array.from({ length: count }, (_, rIdx) => {
    if (level === "easy") {
      // Two positive stones adding to 5..12
      const a = randInt(2, 6);
      const b = randInt(2, 6);
      const target = a + b;
      const solution: BridgeStone[] = [
        { id: `r${rIdx}-s0`, op: "+", value: a },
        { id: `r${rIdx}-s1`, op: "+", value: b },
      ];
      const distractors: BridgeStone[] = [
        { id: `r${rIdx}-d0`, op: "+", value: Math.max(1, a - 1) },
        { id: `r${rIdx}-d1`, op: "+", value: b + 2 },
        { id: `r${rIdx}-d2`, op: "+", value: randInt(1, 7) },
      ];
      return {
        target,
        maxStones: 2,
        stones: shuffle([...solution, ...distractors]),
      };
    }

    if (level === "medium") {
      // 3 stones including + and -, target 8..22
      const a = randInt(7, 13);
      const b = randInt(4, 9);
      const c = randInt(2, 5);
      const target = a + b - c;
      const solution: BridgeStone[] = [
        { id: `r${rIdx}-s0`, op: "+", value: a },
        { id: `r${rIdx}-s1`, op: "+", value: b },
        { id: `r${rIdx}-s2`, op: "-", value: c },
      ];
      const distractors: BridgeStone[] = [
        { id: `r${rIdx}-d0`, op: "+", value: randInt(2, 8) },
        { id: `r${rIdx}-d1`, op: "-", value: randInt(1, 4) },
        { id: `r${rIdx}-d2`, op: "+", value: randInt(3, 10) },
      ];
      return {
        target,
        maxStones: 3,
        stones: shuffle([...solution, ...distractors]),
      };
    }

    // Hard: 3 stones with a multiplier (*2 or *3) + addition/subtraction, target 14..36
    const base = randInt(4, 9);
    const mult = randInt(2, 3);
    const offset = randInt(2, 6);
    const useSub = rIdx % 2 === 1;
    const target = useSub ? base * mult - offset : base * mult + offset;
    const solution: BridgeStone[] = [
      { id: `r${rIdx}-s0`, op: "+", value: base },
      { id: `r${rIdx}-s1`, op: "*", value: mult },
      { id: `r${rIdx}-s2`, op: useSub ? "-" : "+", value: offset },
    ];
    const distractors: BridgeStone[] = [
      { id: `r${rIdx}-d0`, op: "+", value: randInt(2, 8) },
      { id: `r${rIdx}-d1`, op: "-", value: randInt(1, 5) },
      { id: `r${rIdx}-d2`, op: "*", value: mult === 2 ? 3 : 2 },
    ];
    return {
      target,
      maxStones: 3,
      stones: shuffle([...solution, ...distractors]),
    };
  });
}

export function GameZahlenBruecke({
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
  const rounds = useMemo(() => generateBridgeRounds(level, 5), [level, seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [wrongShake, setWrongShake] = useState(false);
  const [roundSolved, setRoundSolved] = useState(false);
  const [done, setDone] = useState(false);

  const round = rounds[roundIdx];
  const pickedStones = pickedIds
    .map((id) => round.stones.find((s) => s.id === id))
    .filter((s): s is BridgeStone => Boolean(s));
  const currentTotal = evaluateBridgeStones(pickedStones);

  const resetAll = (nextLevel: MinigameDifficulty) => {
    setLevel(nextLevel);
    setSeed((s) => s + 1);
    setRoundIdx(0);
    setPickedIds([]);
    setWrongShake(false);
    setRoundSolved(false);
    setDone(false);
  };

  const handleToggleStone = (stone: BridgeStone) => {
    if (roundSolved) return;

    // Remove if already placed
    if (pickedIds.includes(stone.id)) {
      setPickedIds((prev) => prev.filter((id) => id !== stone.id));
      return;
    }

    // Cannot start a bridge with a multiplier or subtraction stone
    if (pickedIds.length === 0 && stone.op !== "+") {
      setWrongShake(true);
      window.setTimeout(() => setWrongShake(false), 380);
      return;
    }

    if (pickedIds.length >= round.maxStones) return;

    const nextIds = [...pickedIds, stone.id];
    const nextStones = nextIds
      .map((id) => round.stones.find((s) => s.id === id))
      .filter((s): s is BridgeStone => Boolean(s));
    const nextTotal = evaluateBridgeStones(nextStones);
    setPickedIds(nextIds);

    if (nextTotal === round.target && nextStones.length >= 2) {
      setRoundSolved(true);
      window.setTimeout(() => {
        if (roundIdx + 1 >= rounds.length) {
          setDone(true);
        } else {
          setRoundIdx((r) => r + 1);
          setPickedIds([]);
          setRoundSolved(false);
        }
      }, 950);
    } else if (nextIds.length >= round.maxStones && nextTotal !== round.target) {
      setWrongShake(true);
      window.setTimeout(() => {
        setWrongShake(false);
        setPickedIds([]);
      }, 550);
    }
  };

  const progressPct = Math.max(0, Math.min(100, Math.round((currentTotal / round.target) * 100)));

  return (
    <MiniGameShell
      title={t("minigames.games.zahlenBruecke.title", "Zahlen-Brücke")}
      accent="emerald"
      icon={<Waypoints className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={resetAll}
      roundIdx={roundIdx}
      totalRounds={rounds.length}
      roundSolved={roundSolved}
      done={done}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.zahlenBruecke.doneTitle", "Brücken-Meister!")}
      doneSubtitle={t(
        "minigames.games.zahlenBruecke.doneSubtitle",
        "Du hast jede Zahlen-Brücke exakt bis zum Schatz gebaut!",
      )}
      onBack={onBack}
      onRestart={() => resetAll(level)}
    >
      <div className="text-center mb-3">
        <h2
          className={`text-lg sm:text-xl font-bold ${MINIGAME_SURFACES.heading}`}
          style={{ fontFamily: "Fredoka, sans-serif" }}
        >
          {t("minigames.games.zahlenBruecke.prompt", {
            target: round.target,
            defaultValue: `Baue die Brücke genau bis ${round.target}!`,
          })}
        </h2>
      </div>

      {/* Glowing Bridge Stage */}
      <motion.div
        animate={reducedMotion ? undefined : wrongShake ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.34 }}
        className={`rounded-3xl border-2 p-4 mb-4 ${MINIGAME_SURFACES.stage} ${
          roundSolved ? "border-[#24DBA0]" : "border-emerald-300/80 dark:border-[#24DBA0]/35"
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          {/* Hero Side */}
          <div className="h-11 w-11 rounded-full bg-[#00C9E8]/20 border-2 border-[#00C9E8] flex items-center justify-center overflow-hidden shrink-0">
            {heroAvatarUrl ? (
              <img src={heroAvatarUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <Sparkles className="h-5 w-5 text-[#00C9E8]" />
            )}
          </div>

          {/* Bridge Planks */}
          <div className="flex-1 flex items-center justify-center gap-1.5 min-h-[46px] flex-wrap">
            {Array.from({ length: round.maxStones }).map((_, slotIdx) => {
              const stone = pickedStones[slotIdx];
              return (
                <button
                  key={slotIdx}
                  type="button"
                  disabled={!stone || roundSolved}
                  onClick={() => stone && handleToggleStone(stone)}
                  data-testid={`minigame-bridge-slot-${slotIdx}`}
                  className={`h-11 min-w-[52px] px-2.5 rounded-xl border-2 font-extrabold text-base flex items-center justify-center transition-all ${
                    stone
                      ? stone.op === "*"
                        ? "bg-amber-400/20 border-[#FFC947] text-amber-900 dark:text-[#FFE28A] cursor-pointer"
                        : stone.op === "-"
                        ? "bg-rose-400/20 border-rose-400 text-rose-800 dark:text-rose-200 cursor-pointer"
                        : "bg-emerald-400/20 border-[#24DBA0] text-emerald-900 dark:text-[#6EEFC4] cursor-pointer"
                      : "bg-slate-100/70 dark:bg-[#0B192B]/70 border-dashed border-[#CFE0EE] dark:border-[#344D63] text-transparent"
                  }`}
                  style={{ fontFamily: "Fredoka, sans-serif" }}
                >
                  {stone ? formatBridgeStone(stone, slotIdx === 0) : "?"}
                </button>
              );
            })}
          </div>

          {/* Target Treasure Chest */}
          <div className="flex flex-col items-center shrink-0">
            <div className="h-11 px-3 rounded-2xl bg-[#FFC947]/20 border-2 border-[#FFC947] flex items-center gap-1 shadow-[0_0_16px_rgba(255,201,71,0.28)]">
              <Trophy className="h-4 w-4 text-[#FFC947]" />
              <span
                className="text-lg font-extrabold text-amber-900 dark:text-[#FFE28A] tabular-nums"
                style={{ fontFamily: "Fredoka, sans-serif" }}
                data-testid="minigame-bridge-target"
              >
                {round.target}
              </span>
            </div>
          </div>
        </div>

        {/* Live Bridge Energy Meter */}
        <div className="flex items-center justify-between text-xs font-bold mb-1">
          <span className={MINIGAME_SURFACES.subtext}>
            {t("minigames.games.zahlenBruecke.currentSum", "Aktueller Stand")}
          </span>
          <span
            className={`tabular-nums ${
              currentTotal === round.target && pickedStones.length >= 2
                ? "text-emerald-600 dark:text-[#24DBA0]"
                : currentTotal > round.target
                ? "text-rose-500"
                : MINIGAME_SURFACES.heading
            }`}
            data-testid="minigame-bridge-current"
          >
            {currentTotal} / {round.target}
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-[#DCEAF6] dark:bg-[#0B192B] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              currentTotal > round.target
                ? "bg-rose-500"
                : "bg-gradient-to-r from-[#00C9E8] to-[#24DBA0]"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </motion.div>

      {/* Number Stones Pool */}
      <div className="grid grid-cols-3 gap-2.5 mb-3">
        {round.stones.map((stone, idx) => {
          const isPicked = pickedIds.includes(stone.id);
          const tone =
            stone.op === "*"
              ? "border-[#FFC947]/70 text-amber-900 dark:text-[#FFE28A]"
              : stone.op === "-"
              ? "border-rose-400/70 text-rose-800 dark:text-rose-200"
              : "border-[#CFE0EE] dark:border-[#344D63] text-[#0E2238] dark:text-[#F4F7FC]";
          return (
            <motion.button
              key={stone.id}
              type="button"
              disabled={roundSolved}
              onClick={() => handleToggleStone(stone)}
              data-testid={`minigame-bridge-stone-${idx}`}
              whileTap={reducedMotion ? undefined : { scale: 0.93 }}
              className={`min-h-[58px] rounded-2xl border-2 font-extrabold text-xl flex items-center justify-center cursor-pointer transition-all ${
                isPicked
                  ? "bg-emerald-500/15 border-[#24DBA0] opacity-45 scale-95"
                  : `bg-white dark:bg-[#1A2C40] hover:border-[#00C9E8] shadow-xs ${tone}`
              }`}
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {formatBridgeStone(stone, pickedIds.length === 0 && stone.op === "+")}
            </motion.button>
          );
        })}
      </div>

      {pickedIds.length > 0 && !roundSolved && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setPickedIds([])}
            data-testid="button-bridge-clear"
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold cursor-pointer ${MINIGAME_SURFACES.secondaryBtn}`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t("minigames.games.zahlenBruecke.clear", "Steine zurücklegen")}
          </button>
        </div>
      )}
    </MiniGameShell>
  );
}
