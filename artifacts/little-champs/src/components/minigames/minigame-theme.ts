import type { MinigameAccent } from "@/lib/minigames-config";

/**
 * Central Design Tokens for the Little Champs Mini-Games World.
 * Dark Mode follows the deep-blue adventure gaming palette (#081522 / #1A2C40 / #344D63 / #00C9E8 / #FFC947 / #24DBA0).
 * Light Mode uses soft pastel sky surfaces with deep-navy text and identical game accent colors.
 */
export const MINIGAME_SURFACES = {
  /** Primary card / container */
  card: "bg-white/95 border-[#CFE0EE] text-[#0E2238] shadow-[0_6px_20px_-8px_rgba(14,34,56,0.14)] dark:bg-[#1A2C40]/95 dark:border-[#344D63] dark:text-[#F4F7FC] dark:shadow-[0_10px_28px_-12px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)]",
  /** Elevated / interactive tile */
  tile: "bg-white border-[#CFE0EE] text-[#0E2238] shadow-xs hover:border-[#00C9E8]/70 dark:bg-[#132437] dark:border-[#2C445C] dark:text-[#F4F7FC] dark:hover:border-[#00C9E8]/60",
  /** Playfield stage */
  stage: "bg-white/90 border-[#CFE0EE] shadow-[0_10px_28px_-14px_rgba(14,34,56,0.16)] dark:bg-[#122234]/95 dark:border-[#2D465E] dark:shadow-[0_14px_34px_-14px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.05)]",
  /** Subtle secondary button */
  secondaryBtn: "bg-white/90 hover:bg-white border border-[#CFE0EE] text-[#0E2238] dark:bg-[#1A2C40] dark:hover:bg-[#223851] dark:border-[#344D63] dark:text-[#F4F7FC]",
  /** Muted secondary text */
  subtext: "text-[#526A82] dark:text-[#A7B8CB]",
  /** Primary heading text */
  heading: "text-[#0E2238] dark:text-[#F4F7FC]",
} as const;

export interface AccentToken {
  pill: string;
  activeBtn: string;
  bar: string;
  stageBorder: string;
  doneBorder: string;
  cta: string;
  iconBg: string;
}

export const MINIGAME_ACCENT_TOKENS: Record<MinigameAccent, AccentToken> = {
  sky: {
    pill: "bg-cyan-500/15 text-cyan-800 border-cyan-400/40 dark:bg-[#00C9E8]/15 dark:text-[#7CEEFF] dark:border-[#00C9E8]/40",
    activeBtn: "bg-gradient-to-r from-[#00C9E8] to-[#00A8C8] text-white shadow-[0_4px_14px_-2px_rgba(0,201,232,0.5)]",
    bar: "from-[#00C9E8] to-[#00D9CD]",
    stageBorder: "border-cyan-300/80 dark:border-[#00C9E8]/35",
    doneBorder: "border-cyan-300 dark:border-[#00C9E8]/45",
    cta: "from-[#00C9E8] to-[#00A8C8]",
    iconBg: "from-[#00C9E8] to-[#0284C7]",
  },
  amber: {
    pill: "bg-amber-500/15 text-amber-800 border-amber-400/40 dark:bg-[#FFC947]/15 dark:text-[#FFD97D] dark:border-[#FFC947]/40",
    activeBtn: "bg-gradient-to-r from-[#FFB020] to-[#F97316] text-white shadow-[0_4px_14px_-2px_rgba(249,115,22,0.48)]",
    bar: "from-[#FFC947] to-[#F97316]",
    stageBorder: "border-amber-300/80 dark:border-[#FFC947]/35",
    doneBorder: "border-amber-300 dark:border-[#FFC947]/45",
    cta: "from-[#FFB020] to-[#F97316]",
    iconBg: "from-[#FFC947] to-[#F97316]",
  },
  emerald: {
    pill: "bg-emerald-500/15 text-emerald-800 border-emerald-400/40 dark:bg-[#24DBA0]/15 dark:text-[#6EEFC4] dark:border-[#24DBA0]/40",
    activeBtn: "bg-gradient-to-r from-[#10B981] to-[#0D9488] text-white shadow-[0_4px_14px_-2px_rgba(36,219,160,0.45)]",
    bar: "from-[#24DBA0] to-[#0D9488]",
    stageBorder: "border-emerald-300/80 dark:border-[#24DBA0]/35",
    doneBorder: "border-emerald-300 dark:border-[#24DBA0]/45",
    cta: "from-[#10B981] to-[#0D9488]",
    iconBg: "from-[#24DBA0] to-[#059669]",
  },
  violet: {
    pill: "bg-violet-500/15 text-violet-800 border-violet-400/40 dark:bg-violet-400/15 dark:text-violet-200 dark:border-violet-400/40",
    activeBtn: "bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-[0_4px_14px_-2px_rgba(139,92,246,0.48)]",
    bar: "from-violet-400 to-purple-500",
    stageBorder: "border-violet-300/80 dark:border-violet-400/35",
    doneBorder: "border-violet-300 dark:border-violet-400/45",
    cta: "from-violet-500 to-purple-600",
    iconBg: "from-violet-500 to-purple-600",
  },
  rose: {
    pill: "bg-rose-500/15 text-rose-800 border-rose-400/40 dark:bg-rose-400/15 dark:text-rose-200 dark:border-rose-400/40",
    activeBtn: "bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-[0_4px_14px_-2px_rgba(244,63,94,0.48)]",
    bar: "from-rose-400 to-pink-500",
    stageBorder: "border-rose-300/80 dark:border-rose-400/35",
    doneBorder: "border-rose-300 dark:border-rose-400/45",
    cta: "from-rose-500 to-pink-500",
    iconBg: "from-rose-500 to-pink-500",
  },
  indigo: {
    pill: "bg-indigo-500/15 text-indigo-800 border-indigo-400/40 dark:bg-indigo-400/15 dark:text-indigo-200 dark:border-indigo-400/40",
    activeBtn: "bg-gradient-to-r from-indigo-500 to-blue-600 text-white shadow-[0_4px_14px_-2px_rgba(99,102,241,0.48)]",
    bar: "from-indigo-400 to-blue-500",
    stageBorder: "border-indigo-300/80 dark:border-indigo-400/35",
    doneBorder: "border-indigo-300 dark:border-indigo-400/45",
    cta: "from-indigo-500 to-blue-600",
    iconBg: "from-indigo-500 to-blue-600",
  },
  teal: {
    pill: "bg-teal-500/15 text-teal-800 border-teal-400/40 dark:bg-[#00D9CD]/15 dark:text-[#7EF5EE] dark:border-[#00D9CD]/40",
    activeBtn: "bg-gradient-to-r from-[#00D9CD] to-[#0891B2] text-white shadow-[0_4px_14px_-2px_rgba(0,217,205,0.45)]",
    bar: "from-[#00D9CD] to-[#0891B2]",
    stageBorder: "border-teal-300/80 dark:border-[#00D9CD]/35",
    doneBorder: "border-teal-300 dark:border-[#00D9CD]/45",
    cta: "from-[#00D9CD] to-[#0891B2]",
    iconBg: "from-[#00D9CD] to-[#0891B2]",
  },
  orange: {
    pill: "bg-orange-500/15 text-orange-800 border-orange-400/40 dark:bg-orange-400/15 dark:text-orange-200 dark:border-orange-400/40",
    activeBtn: "bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-[0_4px_14px_-2px_rgba(249,115,22,0.48)]",
    bar: "from-orange-400 to-red-500",
    stageBorder: "border-orange-300/80 dark:border-orange-400/35",
    doneBorder: "border-orange-300 dark:border-orange-400/45",
    cta: "from-orange-500 to-red-500",
    iconBg: "from-orange-500 to-red-500",
  },
};

export function getWorldBackdropUrl(): string {
  const base = import.meta.env.BASE_URL || "/";
  return `${base.endsWith("/") ? base : `${base}/`}skins/minigames/world-backdrop.webp`;
}

/**
 * Individual WebP cover path mapped strictly by MinigameId.
 * Drop final cover images into `artifacts/little-champs/public/minigame-covers/<id>.webp`
 * and they will automatically replace the gradient+icon fallback.
 */
export function getMinigameCoverUrl(gameId: string): string {
  const base = import.meta.env.BASE_URL || "/";
  return `${base.endsWith("/") ? base : `${base}/`}minigame-covers/${gameId}.webp`;
}
