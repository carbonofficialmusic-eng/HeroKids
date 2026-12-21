import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { Home, Star } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { TOTAL_HIDDEN_STARS } from "@shared/skin-config";
import { MinigamesHeaderPill } from "@/components/minigames/MinigamesDashboardBox";
import "@/styles/kid-hub.css";

export type KidHubView = "home" | "tasks" | "rewards" | "pinboard" | "leaderboard";

export function parseKidHubView(search: string): KidHubView {
  try {
    const params = new URLSearchParams(search);
    const v = params.get("view");
    if (v === "tasks" || v === "rewards" || v === "pinboard" || v === "leaderboard") {
      return v;
    }
  } catch {
    // Ignore malformed search params
  }
  return "home";
}

export interface KidHubHomeProps {
  memberId: string;
  starsFound: number;
  totalPoints: number;
  totalEarned: number;
  showMinigames: boolean;
  openTasksCount: number;
  pendingTasksCount: number;
  totalRewardsCount: number;
  redeemableRewardsCount: number;
  onSelectView: (view: Exclude<KidHubView, "home">) => void;
}

export function KidHubHome({
  memberId,
  starsFound,
  totalPoints,
  totalEarned,
  showMinigames,
  openTasksCount,
  pendingTasksCount,
  totalRewardsCount,
  redeemableRewardsCount,
  onSelectView,
}: KidHubHomeProps) {
  const { t } = useTranslation();

  const availableLabel = t("kidDashboard.available").replace(/:$/, "").trim();
  const totalEarnedLabel = t("kidDashboard.totalEarned").replace(/:$/, "").trim();

  const taskSubline =
    pendingTasksCount > 0
      ? pendingTasksCount === 1
        ? t("kidHub.waitingApprovalSingle", "1 wartet auf Freigabe")
        : t("kidHub.waitingApproval", {
            count: pendingTasksCount,
            defaultValue: `${pendingTasksCount} warten auf Freigabe`,
          })
      : openTasksCount > 0
        ? t("kidHub.openTasks", {
            count: openTasksCount,
            defaultValue: `${openTasksCount} offen`,
          })
        : t("kidHub.allDone", "Alles erledigt");

  const rewardSubline =
    redeemableRewardsCount > 0
      ? t("kidHub.redeemableRewards", {
          count: redeemableRewardsCount,
          defaultValue: `${redeemableRewardsCount} einlösbar`,
        })
      : t("kidHub.rewardsCount", {
          count: totalRewardsCount,
          defaultValue: `${totalRewardsCount} Belohnungen`,
        });

  return (
    <div
      className="lc-hub-root mx-auto w-full max-w-xl pt-1 pb-2"
      data-testid="kid-hub-home"
    >
      {/* Top Status Strip: Classic Stars & Games chips + compact Points chip */}
      <div
        className="flex items-stretch gap-2"
        data-testid="kid-hub-status-row"
      >
        <Link href="/skins" className="block shrink-0" data-testid="kid-hub-stat-stars">
          <div
            className="lc-star-chip flex h-full items-center gap-1.5 bg-gradient-to-r from-yellow-500/60 to-orange-500/60 px-3 py-2 rounded-xl border border-yellow-400/65 cursor-pointer hover:from-yellow-500/75 hover:to-orange-500/75 transition-colors whitespace-nowrap"
            data-testid="link-stars-to-skins"
          >
            <Star className="h-5 w-5 fill-yellow-400 text-yellow-400 shrink-0" />
            <span
              className="text-base font-bold leading-none"
              style={{ fontFamily: "Fredoka, sans-serif" }}
              data-testid="text-stars-found"
            >
              {starsFound}/{TOTAL_HIDDEN_STARS}
            </span>
          </div>
        </Link>

        {showMinigames && (
          <div className="shrink-0 flex items-stretch">
            <MinigamesHeaderPill
              memberId={memberId}
              starsFound={starsFound}
              variant="kid"
            />
          </div>
        )}

        <div
          className="lc-hub-surface lc-hub-points-chip ml-auto flex flex-1 min-w-0 items-center justify-center px-2.5 py-1.5"
          data-testid="kid-hub-stat-points"
        >
          <div className="min-w-0 text-center leading-tight">
            <div className="flex items-baseline justify-center gap-1">
              <span
                className="text-[15px] font-bold text-cyan-600 dark:text-cyan-300 tabular-nums"
                style={{ fontFamily: "Fredoka, sans-serif" }}
                data-testid="text-available-points"
              >
                {totalPoints.toLocaleString()}
              </span>
              <span className="text-[10px] font-medium text-muted-foreground truncate">
                {availableLabel}
              </span>
            </div>
            <div
              className="text-[10px] text-muted-foreground truncate tabular-nums"
              data-testid="text-total-earned"
            >
              {totalEarned.toLocaleString()} {totalEarnedLabel}
            </div>
          </div>
        </div>
      </div>

      {/* Primary Hero Row: Tasks & Rewards with prominent 3D icons */}
      <div className="grid grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => onSelectView("tasks")}
          data-testid="kid-hub-tile-tasks"
          className="lc-hub-surface lc-hub-hero lc-hub-hero-tasks flex flex-col items-center justify-center gap-2 px-3 py-4 text-center cursor-pointer"
        >
          <img
            src="/nav-icons/clipboard.png"
            alt=""
            className="h-24 w-24 object-contain drop-shadow-[0_6px_14px_rgba(34,211,238,0.28)]"
          />
          <span
            className="text-[20px] font-bold text-foreground leading-tight"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {t("kidDashboard.tasks")}
          </span>
          <span className="rounded-full bg-cyan-500/18 border border-cyan-400/45 px-3 py-0.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-200">
            {taskSubline}
          </span>
        </button>

        <Link href="/rewards-board" className="block" data-testid="kid-hub-tile-rewards">
          <div className="lc-hub-surface lc-hub-hero lc-hub-hero-rewards flex h-full flex-col items-center justify-center gap-2 px-3 py-4 text-center cursor-pointer">
            <img
              src="/nav-icons/shop.png"
              alt=""
              className="h-24 w-24 object-contain drop-shadow-[0_6px_14px_rgba(251,191,36,0.32)]"
            />
            <span
              className="text-[20px] font-bold text-foreground leading-tight"
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {t("kidDashboard.rewards")}
            </span>
            <span className="rounded-full bg-amber-500/18 border border-amber-400/45 px-3 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-200">
              {rewardSubline}
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
}

export function KidHubBackBar({
  onBack,
  rightSlot,
}: {
  onBack: () => void;
  rightSlot?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div
      className="mb-2 flex items-center justify-between gap-3"
      data-testid="kid-hub-subview-header"
    >
      <Button
        variant="outline"
        size="sm"
        onClick={onBack}
        data-testid="button-kid-hub-back"
        className="gap-2 rounded-full bg-background/30 backdrop-blur-sm border-border/40"
      >
        <Home className="h-4 w-4" />
        {t("rewardsBoard.backToDashboard", "Zurück zum Dashboard")}
      </Button>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}
