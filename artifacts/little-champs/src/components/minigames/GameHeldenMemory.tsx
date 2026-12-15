import React, { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Grid2x2, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";
import { getMinigameHeroThumbUrl } from "./GameWasFehlt";

const MEMORY_HEROES = [
  { id: "raccoon-girl", fallback: "Waschbär" },
  { id: "fox-girl", fallback: "Fuchs" },
  { id: "bunny-girl", fallback: "Hase" },
  { id: "panda-girl", fallback: "Panda" },
  { id: "cat-girl", fallback: "Katze" },
  { id: "deer-girl", fallback: "Reh" },
  { id: "squirrel-girl", fallback: "Eichhörnchen" },
  { id: "puppy-girl", fallback: "Welpe" },
  { id: "bat-boy", fallback: "Fledermaus" },
  { id: "ninja-shadow", fallback: "Ninja" },
  { id: "spirit-fox", fallback: "Geisterfuchs" },
  { id: "magical-girl", fallback: "Magierin" },
] as const;

export interface MemoryCard {
  uid: string;
  heroId: string;
  fallback: string;
}

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildMemoryDeck(level: MinigameDifficulty): MemoryCard[] {
  const pairCount = level === "easy" ? 3 : level === "medium" ? 6 : 8;
  const chosen = shuffle(MEMORY_HEROES).slice(0, pairCount);
  const deck: MemoryCard[] = chosen.flatMap((hero) => [
    { uid: `${hero.id}-a`, heroId: hero.id, fallback: hero.fallback },
    { uid: `${hero.id}-b`, heroId: hero.id, fallback: hero.fallback },
  ]);
  return shuffle(deck);
}

export function GameHeldenMemory({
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

  const deck = useMemo(() => buildMemoryDeck(level), [level, seed]);
  const totalPairs = deck.length / 2;

  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedHeroIds, setMatchedHeroIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [justMatched, setJustMatched] = useState(false);
  const [locked, setLocked] = useState(false);
  const [done, setDone] = useState(false);

  // Preload all 12 tiny WebP thumbnails immediately
  useEffect(() => {
    if (typeof Image === "undefined") return;
    MEMORY_HEROES.forEach((h) => {
      const img = new Image();
      img.src = getMinigameHeroThumbUrl(h.id);
    });
  }, []);

  const resetAll = (nextLevel: MinigameDifficulty) => {
    setLevel(nextLevel);
    setSeed((s) => s + 1);
    setFlippedUids([]);
    setMatchedHeroIds([]);
    setMoves(0);
    setJustMatched(false);
    setLocked(false);
    setDone(false);
  };

  const handleCardClick = (card: MemoryCard) => {
    if (locked || done) return;
    if (matchedHeroIds.includes(card.heroId)) return;
    if (flippedUids.includes(card.uid)) return;

    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const firstCard = deck.find((c) => c.uid === nextFlipped[0]);
      if (firstCard && firstCard.heroId === card.heroId) {
        const nextMatched = [...matchedHeroIds, card.heroId];
        setMatchedHeroIds(nextMatched);
        setFlippedUids([]);
        setJustMatched(true);
        window.setTimeout(() => setJustMatched(false), 650);

        if (nextMatched.length >= totalPairs) {
          window.setTimeout(() => setDone(true), 700);
        }
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setFlippedUids([]);
          setLocked(false);
        }, 680);
      }
    }
  };

  const gridColsClass = level === "easy" ? "grid-cols-3" : "grid-cols-4";
  const cardHeightClass = level === "hard" ? "h-20" : "h-24";

  return (
    <MiniGameShell
      title={t("minigames.games.heldenMemory.title", "Helden-Memory")}
      accent="teal"
      icon={<Grid2x2 className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={resetAll}
      roundIdx={Math.min(matchedHeroIds.length, Math.max(0, totalPairs - 1))}
      totalRounds={totalPairs}
      roundSolved={justMatched}
      done={done}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.heldenMemory.doneTitle", "Alle Paare gefunden!")}
      doneSubtitle={t("minigames.games.heldenMemory.doneSubtitle", {
        moves,
        defaultValue: `Stark gemerkt – in ${moves} Zügen gelöst!`,
      })}
      onBack={onBack}
      onRestart={() => resetAll(level)}
    >
      <div className="flex items-center justify-between gap-2 mb-3.5 px-1">
        <p className="text-lg font-bold text-[#0E2238] dark:text-[#F4F7FC]" style={{ fontFamily: "Fredoka, sans-serif" }}>
          {t("minigames.games.heldenMemory.prompt", "Finde alle Helden-Paare!")}
        </p>
        <span className="rounded-full bg-[#00D9CD]/15 border border-[#00D9CD]/40 text-teal-800 dark:text-[#7EF5EE] px-3 py-1 text-xs font-bold whitespace-nowrap">
          {t("minigames.games.heldenMemory.pairsFound", {
            found: matchedHeroIds.length,
            total: totalPairs,
            defaultValue: `${matchedHeroIds.length}/${totalPairs} Paare`,
          })}
        </span>
      </div>

      {/* Card Grid */}
      <div className={`grid ${gridColsClass} gap-2.5 my-auto py-2`}>
        {deck.map((card, idx) => {
          const isMatched = matchedHeroIds.includes(card.heroId);
          const isFaceUp = isMatched || flippedUids.includes(card.uid);
          return (
            <motion.button
              key={card.uid}
              type="button"
              onClick={() => handleCardClick(card)}
              data-testid={`minigame-memory-card-${idx}`}
              data-hero-id={card.heroId}
              animate={
                reducedMotion
                  ? undefined
                  : isMatched
                  ? { scale: [1, 1.07, 1] }
                  : { rotateY: isFaceUp ? 0 : 180, scale: 1 }
              }
              whileTap={!isFaceUp && !reducedMotion ? { scale: 0.94 } : undefined}
              transition={{ duration: 0.24 }}
              className={`${cardHeightClass} rounded-2xl border-2 flex items-center justify-center shadow-sm transition-all cursor-pointer ${
                isMatched
                  ? "bg-emerald-50 dark:bg-[#24DBA0]/18 border-[#24DBA0] shadow-[0_0_16px_rgba(36,219,160,0.35)]"
                  : isFaceUp
                  ? "bg-white dark:bg-[#1A2C40] border-[#00D9CD]"
                  : "bg-gradient-to-br from-[#0F2A42] to-[#1A3B58] dark:from-[#16314A] dark:to-[#0E2236] border-[#00D9CD]/45 hover:border-[#00D9CD]"
              }`}
            >
              {isFaceUp ? (
                <img
                  src={getMinigameHeroThumbUrl(card.heroId)}
                  alt={card.fallback}
                  loading="eager"
                  decoding="sync"
                  className={level === "hard" ? "h-14 w-14 object-contain drop-shadow-md" : "h-16 w-16 object-contain drop-shadow-md"}
                />
              ) : (
                <Star className="h-7 w-7 text-[#FFC947] fill-[#FFC947]/35 drop-shadow" />
              )}
            </motion.button>
          );
        })}
      </div>
    </MiniGameShell>
  );
}
