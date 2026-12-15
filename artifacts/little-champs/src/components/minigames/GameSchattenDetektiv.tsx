import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Anchor,
  Bike,
  Bird,
  Castle,
  Cat,
  Crown,
  Fish,
  Flower2,
  Guitar,
  Plane,
  Rocket,
  Sailboat,
  SunMoon,
  Trees,
  Turtle,
  Umbrella,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";

interface SilhouetteMotif {
  id: string;
  color: string;
  bg: string;
  Icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}

const MOTIFS: SilhouetteMotif[] = [
  { id: "rocket", color: "#ef4444", bg: "bg-rose-50 dark:bg-rose-950/30", Icon: Rocket },
  { id: "crown", color: "#f59e0b", bg: "bg-amber-50 dark:bg-amber-950/30", Icon: Crown },
  { id: "castle", color: "#8b5cf6", bg: "bg-violet-50 dark:bg-violet-950/30", Icon: Castle },
  { id: "cat", color: "#f97316", bg: "bg-orange-50 dark:bg-orange-950/30", Icon: Cat },
  { id: "fish", color: "#06b6d4", bg: "bg-cyan-50 dark:bg-cyan-950/30", Icon: Fish },
  { id: "plane", color: "#0ea5e9", bg: "bg-sky-50 dark:bg-sky-950/30", Icon: Plane },
  { id: "sailboat", color: "#14b8a6", bg: "bg-teal-50 dark:bg-teal-950/30", Icon: Sailboat },
  { id: "guitar", color: "#ec4899", bg: "bg-pink-50 dark:bg-pink-950/30", Icon: Guitar },
  { id: "bird", color: "#6366f1", bg: "bg-indigo-50 dark:bg-indigo-950/30", Icon: Bird },
  { id: "turtle", color: "#10b981", bg: "bg-emerald-50 dark:bg-emerald-950/30", Icon: Turtle },
  { id: "umbrella", color: "#3b82f6", bg: "bg-blue-50 dark:bg-blue-950/30", Icon: Umbrella },
  { id: "trees", color: "#16a34a", bg: "bg-green-50 dark:bg-green-950/30", Icon: Trees },
  { id: "bike", color: "#eab308", bg: "bg-yellow-50 dark:bg-yellow-950/30", Icon: Bike },
  { id: "anchor", color: "#0284c7", bg: "bg-sky-50 dark:bg-sky-950/30", Icon: Anchor },
  { id: "flower", color: "#db2777", bg: "bg-pink-50 dark:bg-pink-950/30", Icon: Flower2 },
];

interface ShadowRound {
  target: SilhouetteMotif;
  options: SilhouetteMotif[];
  rotationDeg: number;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildShadowRounds(level: MinigameDifficulty): ShadowRound[] {
  const optionCount = level === "easy" ? 3 : 4;
  const targets = shuffle(MOTIFS).slice(0, 5);
  return targets.map((target) => {
    const distractors = shuffle(MOTIFS.filter((m) => m.id !== target.id)).slice(0, optionCount - 1);
    const rotationDeg =
      level === "hard" ? [90, 180, 270][Math.floor(Math.random() * 3)] : 0;
    return {
      target,
      options: shuffle([target, ...distractors]),
      rotationDeg,
    };
  });
}

export function GameSchattenDetektiv({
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
  const rounds = useMemo(() => buildShadowRounds(level), [level, seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [roundSolved, setRoundSolved] = useState(false);
  const [done, setDone] = useState(false);

  const round = rounds[roundIdx];
  const TargetIcon = round.target.Icon;

  const resetAll = (nextLevel: MinigameDifficulty) => {
    setLevel(nextLevel);
    setSeed((s) => s + 1);
    setRoundIdx(0);
    setWrongId(null);
    setRoundSolved(false);
    setDone(false);
  };

  const handlePick = (motif: SilhouetteMotif) => {
    if (roundSolved) return;
    if (motif.id === round.target.id) {
      setRoundSolved(true);
      setWrongId(null);
      window.setTimeout(() => {
        if (roundIdx + 1 >= rounds.length) {
          setDone(true);
        } else {
          setRoundIdx((r) => r + 1);
          setRoundSolved(false);
        }
      }, 950);
    } else {
      setWrongId(motif.id);
      window.setTimeout(() => setWrongId(null), 420);
    }
  };

  return (
    <MiniGameShell
      title={t("minigames.games.schattenDetektiv.title", "Schatten-Detektiv")}
      accent="teal"
      icon={<SunMoon className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={resetAll}
      roundIdx={roundIdx}
      totalRounds={rounds.length}
      roundSolved={roundSolved}
      done={done}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.schattenDetektiv.doneTitle", "Meister-Detektiv!")}
      doneSubtitle={t("minigames.games.schattenDetektiv.doneSubtitle", "Du hast jeden geheimnisvollen Schatten enttarnt.")}
      onBack={onBack}
      onRestart={() => resetAll(level)}
    >
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold text-foreground" style={{ fontFamily: "Fredoka, sans-serif" }}>
          {t("minigames.games.schattenDetektiv.prompt", "Welches Motiv gehört zu diesem Schatten?")}
        </h2>
        {round.rotationDeg !== 0 && (
          <p className="text-xs font-semibold text-teal-600 dark:text-teal-400 mt-1">
            {t("minigames.games.schattenDetektiv.rotatedHint", "Achtung: Der Schatten ist gedreht!")}
          </p>
        )}
      </div>

      {/* Floating Shadow Stage */}
      <div className="flex items-center justify-center my-auto py-4">
        <motion.div
          key={`shadow-${roundIdx}-${round.target.id}`}
          animate={
            reducedMotion
              ? undefined
              : roundSolved
              ? { scale: [1, 1.12, 1], rotate: 0 }
              : { y: [0, -6, 0], rotate: round.rotationDeg }
          }
          transition={
            roundSolved
              ? { duration: 0.45 }
              : { y: { repeat: Infinity, duration: 2.6, ease: "easeInOut" } }
          }
          className={`h-36 w-36 rounded-3xl border-2 flex items-center justify-center shadow-lg transition-colors ${
            roundSolved
              ? `${round.target.bg} border-teal-400`
              : "bg-slate-200/80 dark:bg-slate-800 border-slate-300 dark:border-slate-700"
          }`}
        >
          <TargetIcon
            className="h-20 w-20 transition-all duration-300"
            style={{
              color: roundSolved ? round.target.color : "#1e293b",
              filter: roundSolved ? "none" : "brightness(0.18) drop-shadow(0 6px 10px rgba(0,0,0,0.28))",
            }}
          />
        </motion.div>
      </div>

      {/* Choice Cards */}
      <div className={`grid gap-3 mt-4 ${round.options.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
        {round.options.map((opt) => {
          const OptIcon = opt.Icon;
          const isWrong = wrongId === opt.id;
          const isCorrect = roundSolved && opt.id === round.target.id;
          return (
            <motion.button
              key={opt.id}
              type="button"
              onClick={() => handlePick(opt)}
              data-testid={`minigame-schatten-option-${opt.id}`}
              animate={
                reducedMotion
                  ? undefined
                  : isWrong
                  ? { x: [0, -7, 7, -4, 4, 0] }
                  : isCorrect
                  ? { scale: [1, 1.08, 1] }
                  : { x: 0, scale: 1 }
              }
              whileTap={reducedMotion ? undefined : { scale: 0.94 }}
              className={`rounded-2xl border-2 p-4 flex items-center justify-center shadow-xs cursor-pointer transition-colors ${
                isCorrect
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400"
                  : isWrong
                  ? "bg-rose-50 dark:bg-rose-950/40 border-rose-400"
                  : `${opt.bg} border-border hover:border-teal-400`
              }`}
            >
              <OptIcon className="h-12 w-12" style={{ color: opt.color }} />
            </motion.button>
          );
        })}
      </div>
    </MiniGameShell>
  );
}
