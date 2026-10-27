import type { ReactNode } from "react";
import "./joinable-rewards-grid.css";

export function JoinableRewardsIcon() {
  return (
    <div className="h-16 w-16 flex items-center justify-center flex-shrink-0">
      <img src="/nav-icons/join-rewards.png" alt="" className="w-14 h-14 object-contain drop-shadow-sm" />
    </div>
  );
}

export function JoinableRewardsGrid({ count, compact = count >= 4, children }: { count: number; compact?: boolean; children: ReactNode }) {
  return (
    <div data-testid="joinable-rewards-grid" data-compact={compact}
      className={compact
        ? "lc-joinable-rewards-grid lc-joinable-rewards-grid--compact"
        : "grid grid-cols-1 sm:grid-cols-2 gap-4"}>
      {children}
    </div>
  );
}
