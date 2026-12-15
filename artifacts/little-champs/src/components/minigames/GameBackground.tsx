import React from "react";
import { getWorldBackdropUrl } from "./minigame-theme";

/**
 * Shared Little Champs Mini-Games atmospheric world background.
 * - Dark Mode: Deep midnight blue (#081522 -> #0B192B -> #102D40) with subtle world art at the bottom edge.
 * - Light Mode: Soft pastel sky gradient (#F2F8FD -> #E5F1FA) with delicate ambient glow.
 * - Central playfield stays calm and uncluttered so focus remains on the game.
 */
export function GameBackground({ children }: { children: React.ReactNode }) {
  const backdropUrl = getWorldBackdropUrl();

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-gradient-to-b from-[#F2F8FD] via-[#E9F3FB] to-[#DCECF8] dark:from-[#081522] dark:via-[#0B192B] dark:to-[#102D40] text-[#0E2238] dark:text-[#F4F7FC]">
      {/* Subtle Top Ambient Cyan Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(0,201,232,0.16),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(0,201,232,0.14),transparent_72%)]"
      />

      {/* Calm Static Decorative Starlight Dots (never flashing or distracting) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden opacity-60 dark:opacity-80">
        <span className="absolute top-14 left-[10%] h-1.5 w-1.5 rounded-full bg-[#FFC947]/70" />
        <span className="absolute top-28 right-[12%] h-1 w-1 rounded-full bg-[#00C9E8]/80" />
        <span className="absolute top-44 left-[22%] h-1 w-1 rounded-full bg-[#00D9CD]/60" />
        <span className="absolute top-20 right-[28%] h-1.5 w-1.5 rounded-full bg-[#FFC947]/50" />
        <span className="absolute bottom-36 left-[8%] h-1.5 w-1.5 rounded-full bg-[#00C9E8]/50" />
        <span className="absolute bottom-44 right-[9%] h-1.5 w-1.5 rounded-full bg-[#FFC947]/60" />
      </div>

      {/* Subtle Little Champs World Art Anchored at the Bottom Edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-44 sm:h-56 opacity-20 dark:opacity-28 bg-cover bg-bottom"
        style={{
          backgroundImage: `url(${backdropUrl})`,
          maskImage: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.35) 55%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.35) 55%, transparent 100%)",
        }}
      />

      {/* Main Content Layer */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
