import React, { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { HelpCircle, Lock, LockOpen, Play, Sparkles, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MinigameDefinition } from "@/lib/minigames-config";
import { MINIGAME_ICONS } from "./minigame-icons";
import { getMinigameCoverUrl } from "./minigame-theme";

interface MinigameCoverCardProps {
  game: MinigameDefinition;
  indexOnPage: number;
  unlocked: boolean;
  revealed: boolean;
  revealStars: number;
  shouldCelebrateUnlock: boolean;
  onUnlockCelebrated?: (gameId: string) => void;
  onSelect: () => void;
}

const STAR_PARTICLES = [
  { x: -34, y: -26, delay: 0.08 },
  { x: 36, y: -24, delay: 0.12 },
  { x: -40, y: 12, delay: 0.16 },
  { x: 40, y: 14, delay: 0.14 },
  { x: 0, y: -42, delay: 0.05 },
  { x: 0, y: 34, delay: 0.18 },
];

export function MinigameCoverCard({
  game,
  indexOnPage,
  unlocked,
  revealed,
  revealStars,
  shouldCelebrateUnlock,
  onUnlockCelebrated,
  onSelect,
}: MinigameCoverCardProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const Icon = MINIGAME_ICONS[game.id];
  const coverUrl = getMinigameCoverUrl(game.id);

  const [imgFailed, setImgFailed] = useState(false);
  const [celebrating, setCelebrating] = useState(
    () => unlocked && shouldCelebrateUnlock && !reducedMotion,
  );

  useEffect(() => {
    if (!celebrating) return;
    const timer = window.setTimeout(() => {
      setCelebrating(false);
      onUnlockCelebrated?.(game.id);
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [celebrating, game.id, onUnlockCelebrated]);

  useEffect(() => {
    if (unlocked && shouldCelebrateUnlock && reducedMotion) {
      onUnlockCelebrated?.(game.id);
    }
  }, [unlocked, shouldCelebrateUnlock, reducedMotion, game.id, onUnlockCelebrated]);

  const title = t(game.titleKey, game.defaultTitle);
  const isInteractiveLocked = !unlocked;
  const showDarkLockedOverlay = isInteractiveLocked || celebrating;

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      data-testid={
        !revealed
          ? `card-minigame-mystery-${game.id}`
          : `card-minigame-${game.id}`
      }
      initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.28,
        delay: reducedMotion ? 0 : indexOnPage * 0.045,
        ease: "easeOut",
      }}
      whileHover={
        reducedMotion
          ? undefined
          : {
              scale: 1.03,
              transition: { type: "spring", stiffness: 360, damping: 24 },
            }
      }
      whileTap={
        reducedMotion
          ? undefined
          : {
              scale: 0.97,
              transition: { type: "spring", stiffness: 450, damping: 26 },
            }
      }
      className={`group relative w-full aspect-[4/3] rounded-[22px] sm:rounded-[24px] overflow-hidden text-left cursor-pointer border transition-[border-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] ${
        unlocked
          ? "border-[#00D9F5]/45 hover:border-[#00E5D4]/90 shadow-[0_12px_28px_-10px_rgba(6,27,50,0.72),0_0_0_1px_rgba(0,217,245,0.12)] hover:shadow-[0_16px_34px_-10px_rgba(0,217,245,0.38),0_0_18px_rgba(0,229,212,0.28)]"
          : "border-[#00D9F5]/22 hover:border-[#FFC94A]/55 shadow-[0_10px_24px_-12px_rgba(6,27,50,0.68)]"
      }`}
    >
      {/* 1. Full-bleed Cover Image (WebP) OR Rich Atmospheric Gradient + Game Icon Fallback */}
      {!revealed ? (
        <div className="absolute inset-0 bg-gradient-to-br from-[#0B2944] via-[#123354] to-[#061B32] flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(0,217,245,0.20),transparent_68%)]"
          />
          <div className="relative flex flex-col items-center justify-center -mt-3">
            <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-[#061B32]/75 border border-[#00D9F5]/35 flex items-center justify-center shadow-lg">
              <HelpCircle className="h-8 w-8 sm:h-9 sm:w-9 text-[#00D9F5]" />
            </div>
          </div>
        </div>
      ) : !imgFailed ? (
        <img
          src={coverUrl}
          alt={title}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ${
            isInteractiveLocked
              ? "brightness-[0.42] saturate-[0.55] scale-[1.01]"
              : "group-hover:scale-[1.04]"
          }`}
        />
      ) : (
        <div
          className={`absolute inset-0 bg-gradient-to-br ${game.gradient} transition-all duration-500 ${
            isInteractiveLocked ? "brightness-[0.42] saturate-[0.5]" : ""
          }`}
        >
          {/* Ambient 3D lighting glow */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_30%_22%,rgba(255,255,255,0.34),transparent_58%),radial-gradient(circle_at_80%_75%,rgba(6,27,50,0.45),transparent_62%)]"
          />
          {/* Subtle decorative rings */}
          <div
            aria-hidden="true"
            className="absolute -top-8 -right-8 h-32 w-32 rounded-full bg-white/10 blur-xl"
          />
          {/* Centered Crisp Game Emblem */}
          <div className="absolute inset-0 flex items-center justify-center pb-7">
            <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-[22px] bg-[#061B32]/28 backdrop-blur-[2px] border border-white/25 flex items-center justify-center shadow-[0_12px_24px_-6px_rgba(6,27,50,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] transition-transform duration-300 group-hover:scale-105">
              <Icon className="h-9 w-9 sm:h-11 sm:w-11 text-white drop-shadow-[0_3px_8px_rgba(6,27,50,0.45)]" />
            </div>
          </div>
        </div>
      )}

      {/* 2. Bottom Navy Readability Gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-[#061B32]/95 via-[#061B32]/58 to-transparent"
      />

      {/* 3. Locked / Mystery Center Overlay */}
      {showDarkLockedOverlay && (
        <motion.div
          initial={false}
          animate={celebrating ? { opacity: 0 } : { opacity: 1 }}
          transition={{ duration: 0.45, delay: celebrating ? 0.42 : 0 }}
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-5 bg-[#061B32]/30"
        >
          <motion.div
            animate={
              celebrating
                ? { scale: [1, 1.24, 0.85], rotate: [0, -10, 14] }
                : { scale: 1, rotate: 0 }
            }
            transition={{ duration: 0.45 }}
            className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-gradient-to-b from-[#FFE07D] via-[#FFC94A] to-[#D99100] p-[2px] shadow-[0_8px_22px_rgba(255,201,74,0.42)]"
          >
            <div className="h-full w-full rounded-[14px] bg-[#0B2944]/90 flex items-center justify-center">
              {celebrating ? (
                <LockOpen className="h-5 w-5 sm:h-6 sm:w-6 text-[#FFC94A]" />
              ) : (
                <Lock className="h-5 w-5 sm:h-6 sm:w-6 text-[#FFC94A]" />
              )}
            </div>
          </motion.div>

          <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#061B32]/85 border border-[#FFC94A]/55 px-2.5 py-0.5 shadow-sm">
            <Star className="h-3.5 w-3.5 fill-[#FFC94A] text-[#FFC94A]" />
            <span
              className="text-xs sm:text-sm font-bold text-[#FFE28A] tabular-nums"
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {!revealed ? `${revealStars} ⭐` : `${game.unlockStars}`}
            </span>
          </div>
        </motion.div>
      )}

      {/* 4. First-Time Unlock Golden Pulse + Star Particles (runs once, ~1000ms) */}
      <AnimatePresence>
        {celebrating && (
          <motion.div
            key="unlock-burst"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0.35, opacity: 0.9 }}
              animate={{ scale: 2.1, opacity: 0 }}
              transition={{ duration: 0.85, ease: "easeOut" }}
              className="h-24 w-24 rounded-full bg-[radial-gradient(circle,rgba(255,201,74,0.75),transparent_70%)]"
            />
            {STAR_PARTICLES.map((p, i) => (
              <motion.div
                key={i}
                initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                animate={{ x: p.x, y: p.y, scale: [0.6, 1.15, 0], opacity: [1, 1, 0] }}
                transition={{ duration: 0.85, delay: p.delay, ease: "easeOut" }}
                className="absolute"
              >
                <Sparkles className="h-4 w-4 text-[#FFC94A] drop-shadow" />
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. Bottom Content Row: Title (Bottom-Left) + Turquoise Play Button (Bottom-Right) */}
      <div className="absolute inset-x-0 bottom-0 p-3 sm:p-3.5 flex items-end justify-between gap-2">
        <h3
          className={`font-bold text-white leading-[1.15] line-clamp-2 drop-shadow-[0_2px_6px_rgba(6,27,50,0.9)] ${
            unlocked
              ? "text-[15px] sm:text-[17px] lg:text-[18px]"
              : "text-[14px] sm:text-[15px] text-white/85"
          }`}
          style={{ fontFamily: "Fredoka, sans-serif" }}
        >
          {!revealed
            ? t("minigames.mysteryBadge", "Geheimes Spiel")
            : title}
        </h3>

        {unlocked && (
          <motion.div
            initial={celebrating ? { scale: 0, opacity: 0 } : false}
            animate={{ scale: 1, opacity: 1 }}
            transition={
              celebrating
                ? { delay: 0.55, type: "spring", stiffness: 360, damping: 18 }
                : { duration: 0.2 }
            }
            data-testid={`button-play-minigame-${game.id}`}
            className="relative h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-gradient-to-br from-[#00E5D4] to-[#00D9F5] flex items-center justify-center shrink-0 shadow-[0_4px_14px_rgba(0,217,245,0.55)] group-hover:shadow-[0_4px_20px_rgba(0,229,212,0.85)] transition-shadow overflow-hidden"
          >
            {/* Subtle top specular reflection */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-1.5 top-0.5 h-3 rounded-full bg-white/40 blur-[1px]"
            />
            <Play className="relative h-4 w-4 sm:h-[18px] sm:w-[18px] fill-[#061B32] text-[#061B32] ml-0.5" />
          </motion.div>
        )}
      </div>
    </motion.button>
  );
}
