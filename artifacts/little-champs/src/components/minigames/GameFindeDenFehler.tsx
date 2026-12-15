import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Apple,
  Bell,
  Cloud,
  Crown,
  Flame,
  Flower2,
  Heart,
  Leaf,
  Moon,
  Search,
  Sparkles,
  Star,
  Sun,
  Umbrella,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";

interface CellSymbol {
  id: string;
  color: string;
  Icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  rotate?: number;
}

const SYMBOLS: Omit<CellSymbol, "rotate">[] = [
  { id: "star", color: "#f59e0b", Icon: Star },
  { id: "heart", color: "#f43f5e", Icon: Heart },
  { id: "sun", color: "#eab308", Icon: Sun },
  { id: "moon", color: "#6366f1", Icon: Moon },
  { id: "cloud", color: "#0ea5e9", Icon: Cloud },
  { id: "leaf", color: "#10b981", Icon: Leaf },
  { id: "flame", color: "#f97316", Icon: Flame },
  { id: "zap", color: "#a855f7", Icon: Zap },
  { id: "apple", color: "#ef4444", Icon: Apple },
  { id: "crown", color: "#d97706", Icon: Crown },
  { id: "bell", color: "#06b6d4", Icon: Bell },
  { id: "flower", color: "#ec4899", Icon: Flower2 },
  { id: "umbrella", color: "#3b82f6", Icon: Umbrella },
  { id: "sparkles", color: "#14b8a6", Icon: Sparkles },
];

interface DiffRound {
  cols: number;
  rows: number;
  left: CellSymbol[];
  right: CellSymbol[];
  diffIndices: number[];
}

function buildDiffRounds(level: MinigameDifficulty): DiffRound[] {
  const cols = level === "easy" ? 3 : 4;
  const rows = level === "hard" ? 4 : 3;
  const diffCount = level === "easy" ? 1 : level === "medium" ? 2 : 3;
  const total = cols * rows;

  return Array.from({ length: 5 }, () => {
    const left: CellSymbol[] = Array.from({ length: total }, () => {
      const sym = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
      return { ...sym, rotate: 0 };
    });
    const right: CellSymbol[] = left.map((s) => ({ ...s }));

    const allIdx = Array.from({ length: total }, (_, i) => i);
    for (let i = allIdx.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [allIdx[i], allIdx[j]] = [allIdx[j], allIdx[i]];
    }
    const diffIndices = allIdx.slice(0, diffCount);

    diffIndices.forEach((idx, n) => {
      const orig = left[idx];
      // On hard, allow one difference to be a different color/rotation of another distinct symbol
      const candidates = SYMBOLS.filter((s) => s.id !== orig.id);
      const replacement = candidates[Math.floor(Math.random() * candidates.length)];
      right[idx] = {
        ...replacement,
        rotate: level === "hard" && n === 0 ? 180 : 0,
      };
    });

    return { cols, rows, left, right, diffIndices };
  });
}

export function GameFindeDenFehler({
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
  const rounds = useMemo(() => buildDiffRounds(level), [level, seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [foundIndices, setFoundIndices] = useState<number[]>([]);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [roundSolved, setRoundSolved] = useState(false);
  const [done, setDone] = useState(false);

  const round = rounds[roundIdx];

  const resetAll = (nextLevel: MinigameDifficulty) => {
    setLevel(nextLevel);
    setSeed((s) => s + 1);
    setRoundIdx(0);
    setFoundIndices([]);
    setWrongIdx(null);
    setRoundSolved(false);
    setDone(false);
  };

  const handleCellClick = (idx: number) => {
    if (roundSolved || foundIndices.includes(idx)) return;
    if (round.diffIndices.includes(idx)) {
      const nextFound = [...foundIndices, idx];
      setFoundIndices(nextFound);
      setWrongIdx(null);
      if (nextFound.length >= round.diffIndices.length) {
        setRoundSolved(true);
        window.setTimeout(() => {
          if (roundIdx + 1 >= rounds.length) {
            setDone(true);
          } else {
            setRoundIdx((r) => r + 1);
            setFoundIndices([]);
            setRoundSolved(false);
          }
        }, 950);
      }
    } else {
      setWrongIdx(idx);
      window.setTimeout(() => setWrongIdx(null), 380);
    }
  };

  const renderBoard = (cells: CellSymbol[], side: "top" | "bottom") => (
    <div
      className="grid gap-1.5 p-2.5 rounded-2xl bg-white/90 dark:bg-[#1A2C40] border-2 border-[#CFE0EE] dark:border-[#344D63] shadow-sm"
      style={{ gridTemplateColumns: `repeat(${round.cols}, minmax(0, 1fr))` }}
    >
      {cells.map((cell, idx) => {
        const Icon = cell.Icon;
        const isFound = foundIndices.includes(idx);
        const isWrong = wrongIdx === idx;
        return (
          <motion.button
            key={`${side}-${idx}`}
            type="button"
            onClick={() => handleCellClick(idx)}
            data-testid={`minigame-fehler-${side}-${idx}`}
            animate={
              reducedMotion
                ? undefined
                : isFound
                ? { scale: [1, 1.15, 1] }
                : isWrong
                ? { x: [0, -4, 4, -2, 2, 0] }
                : { scale: 1, x: 0 }
            }
            whileTap={reducedMotion ? undefined : { scale: 0.9 }}
            className={`relative rounded-xl border-2 flex items-center justify-center cursor-pointer transition-all ${
              round.cols === 3 ? "h-12 w-12" : "h-10 w-10"
            } ${
              isFound
                ? "bg-emerald-50 dark:bg-[#24DBA0]/20 border-[#24DBA0] ring-2 ring-[#24DBA0]/50"
                : "bg-[#F2F8FD] dark:bg-[#122234] border-transparent hover:border-orange-400"
            }`}
          >
            <Icon
              className={round.cols === 3 ? "h-6 w-6" : "h-5 w-5"}
              style={{
                color: cell.color,
                transform: cell.rotate ? `rotate(${cell.rotate}deg)` : undefined,
              }}
            />
          </motion.button>
        );
      })}
    </div>
  );

  return (
    <MiniGameShell
      title={t("minigames.games.findeDenFehler.title", "Finde den Fehler")}
      accent="orange"
      icon={<Search className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={resetAll}
      roundIdx={roundIdx}
      totalRounds={rounds.length}
      roundSolved={roundSolved}
      done={done}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.findeDenFehler.doneTitle", "Adlerauge!")}
      doneSubtitle={t("minigames.games.findeDenFehler.doneSubtitle", "Du hast wirklich jeden Unterschied entdeckt.")}
      onBack={onBack}
      onRestart={() => resetAll(level)}
    >
      <div className="text-center mb-3">
        <h2 className="text-xl font-bold text-foreground" style={{ fontFamily: "Fredoka, sans-serif" }}>
          {t("minigames.games.findeDenFehler.prompt", "Tippe alle Unterschiede an!")}
        </h2>
        <p className="text-xs font-semibold text-orange-600 dark:text-orange-400 mt-1">
          {t("minigames.games.findeDenFehler.foundCount", {
            found: foundIndices.length,
            total: round.diffIndices.length,
            defaultValue: `${foundIndices.length} von ${round.diffIndices.length} gefunden`,
          })}
        </p>
      </div>

      {/* Stacked / Side-by-side Twin Boards */}
      <div className="flex flex-col items-center justify-center gap-3 my-auto">
        {renderBoard(round.left, "top")}
        {renderBoard(round.right, "bottom")}
      </div>
    </MiniGameShell>
  );
}
