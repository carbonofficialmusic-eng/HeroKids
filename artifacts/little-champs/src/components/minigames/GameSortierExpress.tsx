import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Apple,
  Bike,
  Bird,
  Boxes,
  Bus,
  Car,
  Cat,
  Cherry,
  Dog,
  Fish,
  Plane,
  Rabbit,
  Rocket,
  Sailboat,
  Ship,
  Train,
  Turtle,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";

interface SortItem {
  id: string;
  bucketId: string;
  render: (size?: number) => React.ReactNode;
}

interface SortBucket {
  id: string;
  labelKey: string;
  defaultLabel: string;
  color: string;
  renderIcon: () => React.ReactNode;
}

interface SortRound {
  buckets: SortBucket[];
  items: SortItem[];
}

function ShapeSvg({
  shape,
  color,
  size = 44,
}: {
  shape: "circle" | "square" | "triangle" | "star";
  color: string;
  size?: number;
}) {
  if (shape === "circle") {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48">
        <circle cx="24" cy="24" r="18" fill={color} />
      </svg>
    );
  }
  if (shape === "square") {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48">
        <rect x="8" y="8" width="32" height="32" rx="7" fill={color} />
      </svg>
    );
  }
  if (shape === "triangle") {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48">
        <polygon points="24,6 42,40 6,40" fill={color} strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48">
      <polygon
        points="24,4 29.8,17.2 44,18.6 33.2,28 36.4,42 24,34.6 11.6,42 14.8,28 4,18.6 18.2,17.2"
        fill={color}
      />
    </svg>
  );
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildRounds(level: MinigameDifficulty): SortRound[] {
  if (level === "easy") {
    const animalsVsVehicles: SortRound = {
      buckets: [
        {
          id: "animals",
          labelKey: "minigames.games.sortierExpress.buckets.animals",
          defaultLabel: "Tiere",
          color: "bg-emerald-100 border-emerald-300 text-emerald-900 dark:bg-emerald-900/40 dark:border-emerald-700 dark:text-emerald-100",
          renderIcon: () => <Cat className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />,
        },
        {
          id: "vehicles",
          labelKey: "minigames.games.sortierExpress.buckets.vehicles",
          defaultLabel: "Fahrzeuge",
          color: "bg-sky-100 border-sky-300 text-sky-900 dark:bg-sky-900/40 dark:border-sky-700 dark:text-sky-100",
          renderIcon: () => <Car className="h-5 w-5 text-sky-600 dark:text-sky-400" />,
        },
      ],
      items: shuffle([
        { id: "cat", bucketId: "animals", render: (s = 44) => <Cat style={{ width: s, height: s }} className="text-emerald-600" /> },
        { id: "dog", bucketId: "animals", render: (s = 44) => <Dog style={{ width: s, height: s }} className="text-amber-600" /> },
        { id: "car", bucketId: "vehicles", render: (s = 44) => <Car style={{ width: s, height: s }} className="text-sky-600" /> },
        { id: "bus", bucketId: "vehicles", render: (s = 44) => <Bus style={{ width: s, height: s }} className="text-orange-500" /> },
      ]),
    };

    const fruitVsAnimals: SortRound = {
      buckets: [
        {
          id: "fruit",
          labelKey: "minigames.games.sortierExpress.buckets.fruit",
          defaultLabel: "Obst",
          color: "bg-rose-100 border-rose-300 text-rose-900 dark:bg-rose-900/40 dark:border-rose-700 dark:text-rose-100",
          renderIcon: () => <Apple className="h-5 w-5 text-rose-600 dark:text-rose-400" />,
        },
        {
          id: "animals",
          labelKey: "minigames.games.sortierExpress.buckets.animals",
          defaultLabel: "Tiere",
          color: "bg-emerald-100 border-emerald-300 text-emerald-900 dark:bg-emerald-900/40 dark:border-emerald-700 dark:text-emerald-100",
          renderIcon: () => <Rabbit className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />,
        },
      ],
      items: shuffle([
        { id: "apple", bucketId: "fruit", render: (s = 44) => <Apple style={{ width: s, height: s }} className="text-rose-500" /> },
        { id: "cherry", bucketId: "fruit", render: (s = 44) => <Cherry style={{ width: s, height: s }} className="text-red-500" /> },
        { id: "rabbit", bucketId: "animals", render: (s = 44) => <Rabbit style={{ width: s, height: s }} className="text-violet-600" /> },
        { id: "turtle", bucketId: "animals", render: (s = 44) => <Turtle style={{ width: s, height: s }} className="text-emerald-600" /> },
      ]),
    };

    const redVsBlue: SortRound = {
      buckets: [
        {
          id: "red",
          labelKey: "minigames.games.sortierExpress.buckets.red",
          defaultLabel: "Rot",
          color: "bg-rose-100 border-rose-300 text-rose-900 dark:bg-rose-900/40 dark:border-rose-700 dark:text-rose-100",
          renderIcon: () => <ShapeSvg shape="circle" color="#f43f5e" size={20} />,
        },
        {
          id: "blue",
          labelKey: "minigames.games.sortierExpress.buckets.blue",
          defaultLabel: "Blau",
          color: "bg-sky-100 border-sky-300 text-sky-900 dark:bg-sky-900/40 dark:border-sky-700 dark:text-sky-100",
          renderIcon: () => <ShapeSvg shape="circle" color="#0ea5e9" size={20} />,
        },
      ],
      items: shuffle([
        { id: "rc", bucketId: "red", render: (s = 44) => <ShapeSvg shape="circle" color="#f43f5e" size={s} /> },
        { id: "rs", bucketId: "red", render: (s = 44) => <ShapeSvg shape="star" color="#ef4444" size={s} /> },
        { id: "bc", bucketId: "blue", render: (s = 44) => <ShapeSvg shape="square" color="#0ea5e9" size={s} /> },
        { id: "bt", bucketId: "blue", render: (s = 44) => <ShapeSvg shape="triangle" color="#2563eb" size={s} /> },
      ]),
    };

    const roundVsCorner: SortRound = {
      buckets: [
        {
          id: "round",
          labelKey: "minigames.games.sortierExpress.buckets.circle",
          defaultLabel: "Kreis",
          color: "bg-amber-100 border-amber-300 text-amber-900 dark:bg-amber-900/40 dark:border-amber-700 dark:text-amber-100",
          renderIcon: () => <ShapeSvg shape="circle" color="#f59e0b" size={20} />,
        },
        {
          id: "square",
          labelKey: "minigames.games.sortierExpress.buckets.square",
          defaultLabel: "Viereck",
          color: "bg-violet-100 border-violet-300 text-violet-900 dark:bg-violet-900/40 dark:border-violet-700 dark:text-violet-100",
          renderIcon: () => <ShapeSvg shape="square" color="#8b5cf6" size={20} />,
        },
      ],
      items: shuffle([
        { id: "c1", bucketId: "round", render: (s = 44) => <ShapeSvg shape="circle" color="#06b6d4" size={s} /> },
        { id: "c2", bucketId: "round", render: (s = 44) => <ShapeSvg shape="circle" color="#f59e0b" size={s} /> },
        { id: "s1", bucketId: "square", render: (s = 44) => <ShapeSvg shape="square" color="#8b5cf6" size={s} /> },
        { id: "s2", bucketId: "square", render: (s = 44) => <ShapeSvg shape="square" color="#10b981" size={s} /> },
      ]),
    };

    const skyVsWater: SortRound = {
      buckets: [
        {
          id: "sky",
          labelKey: "minigames.games.sortierExpress.buckets.sky",
          defaultLabel: "Fliegt",
          color: "bg-sky-100 border-sky-300 text-sky-900 dark:bg-sky-900/40 dark:border-sky-700 dark:text-sky-100",
          renderIcon: () => <Plane className="h-5 w-5 text-sky-600 dark:text-sky-400" />,
        },
        {
          id: "water",
          labelKey: "minigames.games.sortierExpress.buckets.water",
          defaultLabel: "Schwimmt",
          color: "bg-cyan-100 border-cyan-300 text-cyan-900 dark:bg-cyan-900/40 dark:border-cyan-700 dark:text-cyan-100",
          renderIcon: () => <Fish className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />,
        },
      ],
      items: shuffle([
        { id: "plane", bucketId: "sky", render: (s = 44) => <Plane style={{ width: s, height: s }} className="text-sky-500" /> },
        { id: "bird", bucketId: "sky", render: (s = 44) => <Bird style={{ width: s, height: s }} className="text-indigo-500" /> },
        { id: "fish", bucketId: "water", render: (s = 44) => <Fish style={{ width: s, height: s }} className="text-cyan-500" /> },
        { id: "boat", bucketId: "water", render: (s = 44) => <Sailboat style={{ width: s, height: s }} className="text-teal-600" /> },
      ]),
    };

    return [animalsVsVehicles, skyVsWater, redVsBlue, fruitVsAnimals, roundVsCorner];
  }

  if (level === "medium") {
    const travelBuckets: SortBucket[] = [
      {
        id: "sky",
        labelKey: "minigames.games.sortierExpress.buckets.sky",
        defaultLabel: "Fliegt",
        color: "bg-sky-100 border-sky-300 text-sky-900 dark:bg-sky-900/40 dark:border-sky-700 dark:text-sky-100",
        renderIcon: () => <Plane className="h-5 w-5 text-sky-600 dark:text-sky-400" />,
      },
      {
        id: "water",
        labelKey: "minigames.games.sortierExpress.buckets.water",
        defaultLabel: "Schwimmt",
        color: "bg-cyan-100 border-cyan-300 text-cyan-900 dark:bg-cyan-900/40 dark:border-cyan-700 dark:text-cyan-100",
        renderIcon: () => <Ship className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />,
      },
      {
        id: "road",
        labelKey: "minigames.games.sortierExpress.buckets.road",
        defaultLabel: "Fährt",
        color: "bg-amber-100 border-amber-300 text-amber-900 dark:bg-amber-900/40 dark:border-amber-700 dark:text-amber-100",
        renderIcon: () => <Car className="h-5 w-5 text-amber-600 dark:text-amber-400" />,
      },
    ];

    const shapeBuckets: SortBucket[] = [
      {
        id: "circle",
        labelKey: "minigames.games.sortierExpress.buckets.circle",
        defaultLabel: "Kreis",
        color: "bg-rose-100 border-rose-300 text-rose-900 dark:bg-rose-900/40 dark:border-rose-700 dark:text-rose-100",
        renderIcon: () => <ShapeSvg shape="circle" color="#f43f5e" size={18} />,
      },
      {
        id: "triangle",
        labelKey: "minigames.games.sortierExpress.buckets.triangle",
        defaultLabel: "Dreieck",
        color: "bg-emerald-100 border-emerald-300 text-emerald-900 dark:bg-emerald-900/40 dark:border-emerald-700 dark:text-emerald-100",
        renderIcon: () => <ShapeSvg shape="triangle" color="#10b981" size={18} />,
      },
      {
        id: "star",
        labelKey: "minigames.games.sortierExpress.buckets.star",
        defaultLabel: "Stern",
        color: "bg-amber-100 border-amber-300 text-amber-900 dark:bg-amber-900/40 dark:border-amber-700 dark:text-amber-100",
        renderIcon: () => <ShapeSvg shape="star" color="#f59e0b" size={18} />,
      },
    ];

    const makeTravelRound = (): SortRound => ({
      buckets: travelBuckets,
      items: shuffle([
        { id: "p", bucketId: "sky", render: (s = 44) => <Plane style={{ width: s, height: s }} className="text-sky-500" /> },
        { id: "r", bucketId: "sky", render: (s = 44) => <Rocket style={{ width: s, height: s }} className="text-violet-500" /> },
        { id: "f", bucketId: "water", render: (s = 44) => <Fish style={{ width: s, height: s }} className="text-cyan-500" /> },
        { id: "b", bucketId: "water", render: (s = 44) => <Sailboat style={{ width: s, height: s }} className="text-teal-500" /> },
        { id: "c", bucketId: "road", render: (s = 44) => <Bike style={{ width: s, height: s }} className="text-orange-500" /> },
        { id: "t", bucketId: "road", render: (s = 44) => <Train style={{ width: s, height: s }} className="text-amber-600" /> },
      ]).slice(0, 5),
    });

    const makeShapeRound = (): SortRound => ({
      buckets: shapeBuckets,
      items: shuffle([
        { id: "c1", bucketId: "circle", render: (s = 44) => <ShapeSvg shape="circle" color="#0ea5e9" size={s} /> },
        { id: "c2", bucketId: "circle", render: (s = 44) => <ShapeSvg shape="circle" color="#f59e0b" size={s} /> },
        { id: "t1", bucketId: "triangle", render: (s = 44) => <ShapeSvg shape="triangle" color="#ec4899" size={s} /> },
        { id: "t2", bucketId: "triangle", render: (s = 44) => <ShapeSvg shape="triangle" color="#8b5cf6" size={s} /> },
        { id: "s1", bucketId: "star", render: (s = 44) => <ShapeSvg shape="star" color="#10b981" size={s} /> },
      ]),
    });

    return [makeTravelRound(), makeShapeRound(), makeTravelRound(), makeShapeRound(), makeTravelRound()];
  }

  // Hard: double-attribute sorting (Color + Shape!)
  const makeComboRound = (): SortRound => {
    const buckets: SortBucket[] = [
      {
        id: "blue-circle",
        labelKey: "minigames.games.sortierExpress.buckets.blueCircle",
        defaultLabel: "Blau & Kreis",
        color: "bg-sky-100 border-sky-300 text-sky-900 dark:bg-sky-900/40 dark:border-sky-700 dark:text-sky-100",
        renderIcon: () => <ShapeSvg shape="circle" color="#0ea5e9" size={18} />,
      },
      {
        id: "amber-star",
        labelKey: "minigames.games.sortierExpress.buckets.amberStar",
        defaultLabel: "Gelb & Stern",
        color: "bg-amber-100 border-amber-300 text-amber-900 dark:bg-amber-900/40 dark:border-amber-700 dark:text-amber-100",
        renderIcon: () => <ShapeSvg shape="star" color="#f59e0b" size={18} />,
      },
      {
        id: "other",
        labelKey: "minigames.games.sortierExpress.buckets.other",
        defaultLabel: "Alles andere",
        color: "bg-violet-100 border-violet-300 text-violet-900 dark:bg-violet-900/40 dark:border-violet-700 dark:text-violet-100",
        renderIcon: () => <Boxes className="h-4 w-4 text-violet-600 dark:text-violet-300" />,
      },
    ];
    return {
      buckets,
      items: shuffle([
        { id: "bc1", bucketId: "blue-circle", render: (s = 44) => <ShapeSvg shape="circle" color="#0ea5e9" size={s} /> },
        { id: "as1", bucketId: "amber-star", render: (s = 44) => <ShapeSvg shape="star" color="#f59e0b" size={s} /> },
        { id: "bs", bucketId: "other", render: (s = 44) => <ShapeSvg shape="star" color="#0ea5e9" size={s} /> },
        { id: "ac", bucketId: "other", render: (s = 44) => <ShapeSvg shape="circle" color="#f59e0b" size={s} /> },
        { id: "rt", bucketId: "other", render: (s = 44) => <ShapeSvg shape="triangle" color="#f43f5e" size={s} /> },
      ]),
    };
  };

  return Array.from({ length: 5 }, () => makeComboRound());
}

export function GameSortierExpress({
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
  const rounds = useMemo(() => buildRounds(level), [level, seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [itemIdx, setItemIdx] = useState(0);
  const [bouncedBucket, setBouncedBucket] = useState<string | null>(null);
  const [wrongBucket, setWrongBucket] = useState<string | null>(null);
  const [roundSolved, setRoundSolved] = useState(false);
  const [done, setDone] = useState(false);

  const round = rounds[roundIdx];
  const currentItem = round.items[itemIdx];

  const resetAll = (nextLevel: MinigameDifficulty) => {
    setLevel(nextLevel);
    setSeed((s) => s + 1);
    setRoundIdx(0);
    setItemIdx(0);
    setBouncedBucket(null);
    setWrongBucket(null);
    setRoundSolved(false);
    setDone(false);
  };

  const handleSort = (bucketId: string) => {
    if (!currentItem || roundSolved) return;
    if (currentItem.bucketId === bucketId) {
      setBouncedBucket(bucketId);
      setWrongBucket(null);
      window.setTimeout(() => setBouncedBucket(null), 320);

      if (itemIdx + 1 >= round.items.length) {
        setRoundSolved(true);
        window.setTimeout(() => {
          if (roundIdx + 1 >= rounds.length) {
            setDone(true);
          } else {
            setRoundIdx((r) => r + 1);
            setItemIdx(0);
            setRoundSolved(false);
          }
        }, 950);
      } else {
        setItemIdx((i) => i + 1);
      }
    } else {
      setWrongBucket(bucketId);
      window.setTimeout(() => setWrongBucket(null), 420);
    }
  };

  return (
    <MiniGameShell
      title={t("minigames.games.sortierExpress.title", "Sortier-Express")}
      accent="violet"
      icon={<Boxes className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={resetAll}
      roundIdx={roundIdx}
      totalRounds={rounds.length}
      roundSolved={roundSolved}
      done={done}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.sortierExpress.doneTitle", "Blitzschnell sortiert!")}
      doneSubtitle={t("minigames.games.sortierExpress.doneSubtitle", "Jede Karte ist im genau richtigen Korb gelandet.")}
      onBack={onBack}
      onRestart={() => resetAll(level)}
    >
      <div className="text-center mb-3">
        <h2 className="text-lg font-bold text-[#0E2238] dark:text-[#F4F7FC]" style={{ fontFamily: "Fredoka, sans-serif" }}>
          {t("minigames.games.sortierExpress.prompt", "In welchen Korb gehört diese Karte?")}
        </h2>
        <p className="text-xs font-semibold text-[#526A82] dark:text-[#A7B8CB] mt-0.5">
          {t("minigames.games.sortierExpress.remaining", {
            current: Math.min(itemIdx + 1, round.items.length),
            total: round.items.length,
            defaultValue: `Karte ${Math.min(itemIdx + 1, round.items.length)} von ${round.items.length}`,
          })}
        </p>
      </div>

      {/* Active Card Stage */}
      <div className="flex-1 flex items-center justify-center my-2 min-h-[144px] rounded-3xl bg-white/85 dark:bg-[#122234]/95 border-2 border-violet-300/80 dark:border-violet-400/35 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.55)]">
        <AnimatePresence mode="wait">
          {!roundSolved && currentItem && (
            <motion.div
              key={`${roundIdx}-${itemIdx}-${currentItem.id}`}
              data-testid="minigame-sortier-active-card"
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -24, scale: 0.85 }}
              animate={
                wrongBucket
                  ? { opacity: 1, x: [0, -10, 10, -6, 6, 0], y: 0, scale: 1 }
                  : { opacity: 1, x: 0, y: 0, scale: 1 }
              }
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.5 }}
              transition={{ duration: 0.25 }}
              className="h-32 w-32 rounded-3xl bg-[#F4F9FD] dark:bg-[#1A2C40] border-2 border-violet-400/70 shadow-lg flex items-center justify-center"
            >
              {currentItem.render(56)}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Target Buckets */}
      <div className={`grid gap-3 mt-4 ${round.buckets.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
        {round.buckets.map((bucket) => {
          const isBounced = bouncedBucket === bucket.id;
          const isWrong = wrongBucket === bucket.id;
          return (
            <motion.button
              key={bucket.id}
              type="button"
              onClick={() => handleSort(bucket.id)}
              data-testid={`minigame-sortier-bucket-${bucket.id}`}
              animate={
                reducedMotion
                  ? undefined
                  : isBounced
                  ? { scale: [1, 1.12, 0.96, 1] }
                  : isWrong
                  ? { x: [0, -6, 6, -4, 4, 0] }
                  : { scale: 1, x: 0 }
              }
              whileTap={reducedMotion ? undefined : { scale: 0.95 }}
              className={`rounded-2xl border-2 px-2 py-4 flex flex-col items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors ${bucket.color}`}
            >
              <div className="h-10 w-10 rounded-xl bg-white/80 dark:bg-black/20 flex items-center justify-center shadow-xs">
                {bucket.renderIcon()}
              </div>
              <span className="text-xs font-extrabold text-center leading-tight">
                {t(bucket.labelKey, bucket.defaultLabel)}
              </span>
            </motion.button>
          );
        })}
      </div>
    </MiniGameShell>
  );
}
