import React from "react";
import { getWorldBackdropUrl } from "./minigame-theme";

/**
 * Shared Little Champs Mini-Games background wrapper.
 * - Preserves the member's active skin background rendered by App.tsx's BackgroundWrapper,
 *   adding only a gentle translucent scrim so cards and playfields stay high-contrast and calm.
 * - When no skin background is active (`data-skin-background="hidden"`), falls back to the
 *   deep-blue Dark Mode / pastel-sky Light Mode gradient with subtle world art at the bottom.
 */
export function GameBackground({ children }: { children: React.ReactNode }) {
  const backdropUrl = getWorldBackdropUrl();

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden text-[#0E2238] dark:text-[#F4F7FC] [data-skin-background='hidden']_&:bg-gradient-to-b [data-skin-background='hidden']_&:from-[#F2F8FD] [data-skin-background='hidden']_&:via-[#E9F3FB] [data-skin-background='hidden']_&:to-[#DCECF8] [data-skin-background='hidden']_&:dark:from-[#081522] [data-skin-background='hidden']_&:dark:via-[#0B192B] [data-skin-background='hidden']_&:dark:to-[#102D40]">
      {/* Gentle translucent scrim over the active skin background so text & game boards stay crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[#F2F8FD]/45 dark:bg-[#081522]/50 backdrop-blur-[2px] [data-skin-background='hidden']_&:hidden"
      />

      {/* Fallback atmospheric world art only when no skin background is active */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-44 sm:h-56 opacity-20 dark:opacity-28 bg-cover bg-bottom hidden [data-skin-background='hidden']_&:block"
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
