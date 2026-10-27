import type { ReactNode } from "react";
import "./joinable-rewards-grid.css";

export function JoinableRewardsIcon() {
  return (
    <div className="h-24 w-24 flex items-center justify-center flex-shrink-0 -my-2">
      <img src="/nav-icons/join-rewards.png" alt="" className="w-full h-full object-contain drop-shadow-sm" />
    </div>
  );
}

export function JoinableRewardsGrid({ count, children }: { count: number; children: ReactNode }) {
  return (
    <div data-testid="joinable-rewards-grid" data-compact={count >= 4}
      className={count >= 4
        ? "lc-joinable-rewards-grid lc-joinable-rewards-grid--compact"
        : "grid grid-cols-1 sm:grid-cols-2 gap-4"}>
      {children}
    </div>
  );
}
