import React, { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Eye, Sparkles, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDifficulty } from "@/lib/minigames-config";
import { MiniGameShell } from "./MiniGameShell";

/**
 * Tiny 160px WebP avatar copies (~3-6 KB each) so memorize-phase images appear
 * instantaneously instead of loading ~500 KB full-size PNGs during a 2.5s timer.
 */
export function getMinigameHeroThumbUrl(heroId: string): string {
  const base = import.meta.env.BASE_URL || "/";
  return `${base.endsWith("/") ? base : `${base}/`}skins/minigames/${heroId}.webp`;
}

const HERO_POOL = [
  { id: "raccoon-girl", labelKey: "skins.raccoon-girl", fallback: "Waschbär" },
  { id: "fox-girl", labelKey: "skins.fox-girl", fallback: "Fuchs" },
  { id: "bunny-girl", labelKey: "skins.bunny-girl", fallback: "Hase" },
  { id: "panda-girl", labelKey: "skins.panda-girl", fallback: "Panda" },
  { id: "cat-girl", labelKey: "skins.cat-girl", fallback: "Katze" },
  { id: "deer-girl", labelKey: "skins.deer-girl", fallback: "Reh" },
  { id: "squirrel-girl", labelKey: "skins.squirrel-girl", fallback: "Eichhörnchen" },
  { id: "puppy-girl", labelKey: "skins.puppy-girl", fallback: "Welpe" },
  { id: "bat-boy", labelKey: "skins.bat-boy", fallback: "Fledermaus" },
  { id: "ninja-shadow", labelKey: "skins.ninja-shadow", fallback: "Ninja" },
  { id: "spirit-fox", labelKey: "skins.spirit-fox", fallback: "Geisterfuchs" },
  { id: "magical-girl", labelKey: "skins.magical-girl", fallback: "Magierin" },
] as const;

type HeroItem = (typeof HERO_POOL)[number];

export interface WasFehltRound {
  shown: HeroItem[];
  remaining: HeroItem[];
  missing: HeroItem;
  options: HeroItem[];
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
 * Progressive distractor strategy so kids genuinely use memory instead of pure elimination:
 * - Easy (3 options):   1 unseen hero + 1 still-visible hero + missing hero
 * - Medium (4 options): 2 unseen heroes + 1 still-visible hero + missing hero (positions shuffled)
 * - Hard (4 options):   3 unseen heroes + 0 still-visible heroes + missing hero (5 shown, shuffled)
 */
export function generateWasFehltRounds(level: MinigameDifficulty, count: number): WasFehltRound[] {
  const shownCount = level === "hard" ? 5 : 4;
  const unseenDistractorCount = level === "easy" ? 1 : level === "medium" ? 2 : 3;
  const visibleDistractorCount = level === "hard" ? 0 : 1;

  return Array.from({ length: count }).map(() => {
    const picked = shuffle(HERO_POOL);
    const shown = picked.slice(0, shownCount);
    const unseenPool = picked.slice(shownCount);
    const missingIdx = Math.floor(Math.random() * shown.length);
    const missing = shown[missingIdx];
    const remainingBase = shown.filter((h) => h.id !== missing.id);
    const remaining = level === "easy" ? remainingBase : shuffle(remainingBase);

    const unseenDistractors = unseenPool.slice(0, unseenDistractorCount);
    const visibleDistractors = shuffle(remainingBase).slice(0, visibleDistractorCount);
    const options = shuffle([missing, ...unseenDistractors, ...visibleDistractors]);

    return { shown, remaining, missing, options };
  });
}

interface GameWasFehltProps {
  heroAvatarUrl?: string;
  onBack: () => void;
}

export function GameWasFehlt({ heroAvatarUrl, onBack }: GameWasFehltProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const totalRounds = 5;

  const [level, setLevel] = useState<MinigameDifficulty>("easy");
  const [sessionId, setSessionId] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [phase, setPhase] = useState<"memorize" | "flip" | "guess" | "correct" | "done">("memorize");
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [roundImagesReady, setRoundImagesReady] = useState(false);

  const rounds = useMemo(() => generateWasFehltRounds(level, totalRounds), [level, sessionId]);
  const round = rounds[roundIdx];
  const memorizeMs = level === "hard" ? 2500 : level === "medium" ? 2900 : 3200;

  // Preload all 12 tiny (~4 KB) WebP thumbnails once when entering the game
  useEffect(() => {
    if (typeof Image === "undefined") return;
    HERO_POOL.forEach((hero) => {
      const img = new Image();
      img.src = getMinigameHeroThumbUrl(hero.id);
    });
  }, []);

  // Ensure current round's shown images are loaded before starting the memorize countdown
  useEffect(() => {
    if (phase !== "memorize") return;
    if (typeof Image === "undefined") {
      setRoundImagesReady(true);
      return;
    }
    let cancelled = false;
    setRoundImagesReady(false);

    const urls = round.shown.map((h) => getMinigameHeroThumbUrl(h.id));
    let loaded = 0;
    const markReady = () => {
      if (!cancelled) setRoundImagesReady(true);
    };
    const safetyTimer = setTimeout(markReady, 1000);

    urls.forEach((url) => {
      const img = new Image();
      const onDone = () => {
        loaded += 1;
        if (loaded >= urls.length) {
          clearTimeout(safetyTimer);
          markReady();
        }
      };
      img.onload = onDone;
      img.onerror = onDone;
      img.src = url;
      if (img.complete) onDone();
    });

    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
    };
  }, [phase, roundIdx, level, sessionId, round.shown]);

  useEffect(() => {
    if (phase !== "memorize" || !roundImagesReady) return;
    const timer = setTimeout(() => {
      if (reducedMotion) {
        setPhase("guess");
      } else {
        setPhase("flip");
      }
    }, memorizeMs);
    return () => clearTimeout(timer);
  }, [phase, roundImagesReady, roundIdx, level, sessionId, reducedMotion, memorizeMs]);

  useEffect(() => {
    if (phase !== "flip") return;
    const timer = setTimeout(() => setPhase("guess"), 380);
    return () => clearTimeout(timer);
  }, [phase]);

  const restart = (nextLevel: MinigameDifficulty = level) => {
    setLevel(nextLevel);
    setSessionId((s) => s + 1);
    setRoundIdx(0);
    setWrongId(null);
    setPhase("memorize");
  };

  const handlePick = (id: string) => {
    if (phase !== "guess") return;
    if (id === round.missing.id) {
      setWrongId(null);
      setPhase("correct");
      setTimeout(() => {
        if (roundIdx + 1 >= totalRounds) {
          setPhase("done");
        } else {
          setRoundIdx((r) => r + 1);
          setPhase("memorize");
        }
      }, 1050);
    } else {
      setWrongId(id);
      setTimeout(() => setWrongId(null), 500);
    }
  };

  return (
    <MiniGameShell
      title={t("minigames.games.wasFehlt.title", "Was fehlt?")}
      accent="sky"
      icon={<Eye className="h-3.5 w-3.5" />}
      level={level}
      onChangeLevel={restart}
      roundIdx={roundIdx}
      totalRounds={totalRounds}
      roundSolved={phase === "correct"}
      done={phase === "done"}
      heroAvatarUrl={heroAvatarUrl}
      doneTitle={t("minigames.games.wasFehlt.doneTitle", "Klasse gemerkt!")}
      doneSubtitle={t("minigames.games.wasFehlt.doneSubtitle", "Du hast alle 5 Runden gemeistert – Lust auf noch eine Runde?")}
      onBack={onBack}
      onRestart={() => restart()}
    >
      {/* Status Banner */}
      <div className="rounded-2xl bg-card border border-border px-4 py-3 mb-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <p className="text-base font-bold text-foreground" style={{ fontFamily: "Fredoka, sans-serif" }}>
            {phase === "memorize" || phase === "flip"
              ? t("minigames.games.wasFehlt.memorizePrompt", "Merk dir diese Helden!")
              : phase === "correct"
              ? t("minigames.correct", "Genau richtig!")
              : level === "easy"
              ? t("minigames.games.wasFehlt.guessPrompt", "Wer ist verschwunden?")
              : t("minigames.games.wasFehlt.guessShuffledPrompt", "Plätze getauscht – wer fehlt?")}
          </p>
          {phase === "correct" && <Sparkles className="h-5 w-5 text-amber-500 shrink-0" />}
        </div>

        {phase === "memorize" && roundImagesReady && (
          <div className="mt-2 h-2 w-full rounded-full bg-sky-100 dark:bg-sky-950 overflow-hidden">
            <motion.div
              key={`bar-${sessionId}-${roundIdx}-${level}`}
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400"
              initial={{ width: "100%" }}
              animate={{ width: "0%" }}
              transition={{ duration: memorizeMs / 1000, ease: "linear" }}
            />
          </div>
        )}
      </div>

      {/* Playfield */}
      <div className="rounded-3xl bg-gradient-to-b from-sky-50 to-card dark:from-sky-950/30 dark:to-card border-2 border-sky-200/80 dark:border-sky-800/70 p-4 mb-5 shadow-xs">
        <div className="grid grid-cols-2 gap-3">
          {phase === "memorize" || phase === "flip"
            ? round.shown.map((hero, idx) => (
                <motion.div
                  key={hero.id}
                  layout
                  initial={reducedMotion ? { opacity: 1 } : { scale: 0.72, opacity: 0 }}
                  animate={
                    phase === "flip" && !reducedMotion
                      ? { rotateY: 90, opacity: 0.2, scale: 0.92 }
                      : { rotateY: 0, scale: 1, opacity: 1 }
                  }
                  transition={{
                    delay: phase === "flip" ? 0 : idx * 0.06,
                    type: "spring",
                    stiffness: 260,
                    damping: 20,
                  }}
                  className="rounded-2xl bg-card border border-border p-2.5 flex flex-col items-center shadow-xs"
                >
                  <img src={getMinigameHeroThumbUrl(hero.id)} alt={t(hero.labelKey, hero.fallback)} loading="eager" decoding="sync" className="h-20 w-20 object-contain" />
                </motion.div>
              ))
            : [
                ...round.remaining.map((hero) => (
                  <motion.div
                    key={hero.id}
                    layout
                    initial={reducedMotion ? { opacity: 1 } : { rotateY: -90, opacity: 0 }}
                    animate={{ rotateY: 0, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 220, damping: 20 }}
                    className="rounded-2xl bg-card border border-border p-2.5 flex flex-col items-center shadow-xs"
                  >
                    <img src={getMinigameHeroThumbUrl(hero.id)} alt={t(hero.labelKey, hero.fallback)} loading="eager" decoding="sync" className="h-20 w-20 object-contain" />
                  </motion.div>
                )),
                <motion.div
                  key="missing-slot"
                  layout
                  initial={reducedMotion ? { opacity: 1 } : { scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`rounded-2xl p-2.5 flex flex-col items-center justify-center border-2 min-h-[104px] ${
                    phase === "correct"
                      ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400"
                      : "bg-amber-50 dark:bg-amber-950/30 border-dashed border-amber-400"
                  }`}
                >
                  {phase === "correct" ? (
                    <motion.img
                      initial={reducedMotion ? undefined : { scale: 0.4, rotate: -12 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 16 }}
                      src={getMinigameHeroThumbUrl(round.missing.id)}
                      alt={t(round.missing.labelKey, round.missing.fallback)}
                      loading="eager"
                      decoding="sync"
                      className="h-20 w-20 object-contain"
                    />
                  ) : (
                    <motion.div
                      animate={reducedMotion ? undefined : { scale: [1, 1.12, 1] }}
                      transition={{ repeat: Infinity, duration: 1.6 }}
                      className="flex flex-col items-center"
                    >
                      <Star className="h-10 w-10 text-amber-400 fill-amber-200" />
                      <span className="text-xs font-bold text-amber-700 dark:text-amber-300 mt-1" style={{ fontFamily: "Fredoka, sans-serif" }}>
                        ?
                      </span>
                    </motion.div>
                  )}
                </motion.div>,
              ]}
        </div>
      </div>

      {/* Choice Cards */}
      <div className="mt-auto">
        <p className="text-xs font-bold text-muted-foreground mb-2 text-center">
          {phase === "memorize" || phase === "flip"
            ? t("minigames.getReady", "Gleich geht’s los…")
            : t("minigames.games.wasFehlt.pickHint", "Tippe auf den fehlenden Helden:")}
        </p>
        <div className={`grid gap-2.5 ${round.options.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}>
          {round.options.map((opt) => {
            const isWrong = wrongId === opt.id;
            const isRightReveal = phase === "correct" && opt.id === round.missing.id;
            return (
              <motion.button
                key={opt.id}
                type="button"
                disabled={phase !== "guess"}
                whileTap={phase === "guess" && !reducedMotion ? { scale: 0.92 } : undefined}
                animate={isWrong && !reducedMotion ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                transition={{ duration: 0.35 }}
                onClick={() => handlePick(opt.id)}
                data-testid={`minigame-was-fehlt-option-${opt.id}`}
                className={`rounded-2xl border-2 p-2 flex flex-col items-center transition-colors cursor-pointer ${
                  isRightReveal
                    ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 shadow-md"
                    : isWrong
                    ? "bg-rose-50 dark:bg-rose-950/40 border-rose-400"
                    : phase !== "guess"
                    ? "bg-muted/60 border-border opacity-45 cursor-default"
                    : "bg-card border-border hover:border-sky-400 shadow-xs"
                }`}
              >
                <img src={getMinigameHeroThumbUrl(opt.id)} alt={t(opt.labelKey, opt.fallback)} loading="eager" decoding="sync" className="h-16 w-16 object-contain" />
              </motion.button>
            );
          })}
        </div>
      </div>
    </MiniGameShell>
  );
}
