import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ChevronRight, Gamepad2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TOTAL_HIDDEN_STARS } from "@shared/skin-config";
import {
  MINIGAMES_CATALOG,
  getSeenUnlockedMinigameCount,
  getUnlockedMinigames,
} from "@/lib/minigames-config";
import familyGoalsIcon from "@assets/family-goals-icon.png";

export type KidHubView =
  | "home"
  | "tasks"
  | "join"
  | "pinboard"
  | "bonuses"
  | "leaderboard";

export function parseKidHubView(search: string): KidHubView {
  try {
    const params = new URLSearchParams(search);
    const v = params.get("view");
    if (
      v === "tasks" ||
      v === "join" ||
      v === "pinboard" ||
      v === "bonuses" ||
      v === "leaderboard"
    ) {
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
  activeTreasureCount: number;
  joinableRewardsCount: number;
  openPollsCount: number;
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
  activeTreasureCount,
  joinableRewardsCount,
  openPollsCount,
  onSelectView,
}: KidHubHomeProps) {
  const { t } = useTranslation();

  const unlockedGamesCount = getUnlockedMinigames(
    MINIGAMES_CATALOG,
    starsFound,
  ).length;
  const totalGamesCount = MINIGAMES_CATALOG.length;
  // Exact same show/hide rule as MinigamesHeaderPill: only visible when feature is enabled AND >= 1 game is unlocked.
  const canShowGames = showMinigames && unlockedGamesCount > 0;
  const hasNewGame =
    canShowGames &&
    unlockedGamesCount > getSeenUnlockedMinigameCount(memberId);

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
      className="lc-hub-root mx-auto w-full max-w-xl pt-1 pb-6"
      data-testid="kid-hub-home"
    >
      {/* Top Status Strip: Stars, Games (same visibility logic), Points (verfügbar + total verdient) */}
      <div
        className={`grid gap-2.5 ${canShowGames ? "grid-cols-3" : "grid-cols-2"}`}
        data-testid="kid-hub-status-row"
      >
        <Link href="/skins" className="block" data-testid="kid-hub-stat-stars">
          <div className="lc-hub-surface lc-hub-pill lc-hub-pill-stars flex h-full items-center justify-center gap-2 px-2.5 py-2 cursor-pointer">
            <Star className="h-5 w-5 fill-yellow-400 text-yellow-400 shrink-0" />
            <div className="min-w-0 leading-tight">
              <div
                className="text-[15px] font-bold text-foreground tabular-nums"
                style={{ fontFamily: "Fredoka, sans-serif" }}
              >
                {starsFound}/{TOTAL_HIDDEN_STARS}
              </div>
              <div className="text-[11px] font-medium text-muted-foreground truncate">
                {t("common.stars", "Sterne")}
              </div>
            </div>
          </div>
        </Link>

        {canShowGames && (
          <Link href="/minigames" className="block" data-testid="kid-hub-stat-games">
            <div className="lc-hub-surface lc-hub-pill lc-hub-pill-games relative flex h-full items-center justify-center gap-2 px-2.5 py-2 cursor-pointer">
              <Gamepad2 className="h-5 w-5 text-cyan-500 dark:text-cyan-400 shrink-0" />
              <div className="min-w-0 leading-tight">
                <div
                  className="text-[15px] font-bold text-foreground tabular-nums"
                  style={{ fontFamily: "Fredoka, sans-serif" }}
                >
                  {unlockedGamesCount}/{totalGamesCount}
                </div>
                <div className="text-[11px] font-medium text-muted-foreground truncate">
                  {t("minigames.title", "Minispiele")}
                </div>
              </div>
              {hasNewGame && (
                <span
                  data-testid="kid-hub-games-new-badge"
                  className="absolute -top-2 -right-1.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow"
                >
                  {t("minigames.newBadge", "Neu")}
                </span>
              )}
            </div>
          </Link>
        )}

        <div
          className="lc-hub-surface lc-hub-pill lc-hub-pill-points flex h-full items-center justify-center px-2.5 py-2"
          data-testid="kid-hub-stat-points"
        >
          <div className="min-w-0 text-center leading-tight">
            <div className="flex items-baseline justify-center gap-1">
              <span
                className="text-[15px] font-bold text-foreground tabular-nums"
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
              className="mt-0.5 text-[10px] text-muted-foreground truncate tabular-nums"
              data-testid="text-total-earned"
            >
              {totalEarned.toLocaleString()} {totalEarnedLabel}
            </div>
          </div>
        </div>
      </div>

      {/* Primary Hero Row: Tasks & Rewards */}
      <div className="grid grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => onSelectView("tasks")}
          data-testid="kid-hub-tile-tasks"
          className="lc-hub-surface lc-hub-hero lc-hub-hero-tasks flex flex-col items-center justify-center gap-2.5 px-3 py-5 text-center cursor-pointer"
        >
          <img
            src="/nav-icons/clipboard.png"
            alt=""
            className="h-16 w-16 object-contain drop-shadow-sm"
          />
          <span
            className="text-[19px] font-bold text-foreground leading-tight"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {t("kidDashboard.tasks")}
          </span>
          <span className="rounded-full bg-cyan-500/15 border border-cyan-500/35 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
            {taskSubline}
          </span>
        </button>

        <Link href="/rewards-board" className="block" data-testid="kid-hub-tile-rewards">
          <div className="lc-hub-surface lc-hub-hero lc-hub-hero-rewards flex h-full flex-col items-center justify-center gap-2.5 px-3 py-5 text-center cursor-pointer">
            <img
              src="/nav-icons/shop.png"
              alt=""
              className="h-16 w-16 object-contain drop-shadow-sm"
            />
            <span
              className="text-[19px] font-bold text-foreground leading-tight"
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {t("kidDashboard.rewards")}
            </span>
            <span className="rounded-full bg-amber-500/15 border border-amber-500/35 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              {rewardSubline}
            </span>
          </div>
        </Link>
      </div>

      {/* Full-Width Bar: Schatztruhe */}
      <Link href="/my-rewards" className="block" data-testid="kid-hub-tile-treasure">
        <div className="lc-hub-surface lc-hub-treasure flex items-center justify-between gap-3 px-4 py-3 cursor-pointer">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/nav-icons/chest.png"
              alt=""
              className="h-11 w-11 object-contain drop-shadow-sm shrink-0"
            />
            <span
              className="text-[18px] font-bold text-foreground truncate"
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {t("kidDashboard.myRewards")}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {activeTreasureCount > 0 && (
              <span className="rounded-full bg-amber-500/20 border border-amber-400/45 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                {activeTreasureCount}
              </span>
            )}
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </div>
        </div>
      </Link>

      {/* Secondary 2-Column Adaptive Glass Button Grid */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onSelectView("join")}
          data-testid="kid-hub-tile-join"
          className="lc-hub-surface lc-hub-nav-btn relative flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="lc-hub-icon-well">
            <img
              src="/nav-icons/join-rewards.png"
              alt=""
              className="h-8 w-8 object-contain"
            />
          </span>
          <span
            className="text-[14px] font-bold text-foreground leading-snug"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {t("kidDashboard.joinRewards", "Mitmachen")}
          </span>
          {joinableRewardsCount > 0 && (
            <span className="ml-auto rounded-full bg-blue-500 px-1.5 py-0.5 text-[11px] font-bold text-white shrink-0">
              {joinableRewardsCount}
            </span>
          )}
        </button>

        {canShowGames && (
          <Link href="/minigames" className="block" data-testid="kid-hub-tile-minigames">
            <div className="lc-hub-surface lc-hub-nav-btn relative flex h-full items-center gap-2.5 text-left cursor-pointer">
              <span className="lc-hub-icon-well">
                <img
                  src="/nav-icons/minigames.png"
                  alt=""
                  className="h-8 w-8 object-contain"
                />
              </span>
              <span
                className="text-[14px] font-bold text-foreground leading-snug"
                style={{ fontFamily: "Fredoka, sans-serif" }}
              >
                {t("minigames.title", "Minispiele")}
              </span>
            </div>
          </Link>
        )}

        <button
          type="button"
          onClick={() => onSelectView("pinboard")}
          data-testid="kid-hub-tile-pinboard"
          className="lc-hub-surface lc-hub-nav-btn flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="lc-hub-icon-well">
            <img
              src="/nav-icons/pinboard.png"
              alt=""
              className="h-8 w-8 object-contain"
            />
          </span>
          <span
            className="text-[14px] font-bold text-foreground leading-snug"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {t("pinboard.title", "Pinnwand")}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView("bonuses")}
          data-testid="kid-hub-tile-bonuses"
          className="lc-hub-surface lc-hub-nav-btn flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="lc-hub-icon-well">
            <img
              src="/nav-icons/bonus.png"
              alt=""
              className="h-8 w-8 object-contain"
            />
          </span>
          <span
            className="text-[14px] font-bold text-foreground leading-snug"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {t("kidDashboard.bonusRewards", "Bonus-Belohnungen")}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView("leaderboard")}
          data-testid="kid-hub-tile-leaderboard"
          className="lc-hub-surface lc-hub-nav-btn flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="lc-hub-icon-well">
            <img
              src="/nav-icons/trophy.png"
              alt=""
              className="h-8 w-8 object-contain"
            />
          </span>
          <span
            className="text-[14px] font-bold text-foreground leading-snug"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {t("leaderboard.title", "Bestenliste")}
          </span>
        </button>

        <Link href="/family-goals" className="block" data-testid="kid-hub-tile-goals">
          <div className="lc-hub-surface lc-hub-nav-btn relative flex h-full items-center gap-2.5 text-left cursor-pointer">
            <span className="lc-hub-icon-well overflow-hidden">
              <img
                src={familyGoalsIcon}
                alt=""
                className="h-9 w-9 scale-125 object-contain"
              />
            </span>
            <span
              className="text-[14px] font-bold text-foreground leading-snug"
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {t("kidDashboard.familyGoals", "Familienziele")}
            </span>
            {openPollsCount > 0 && (
              <span className="ml-auto rounded-full bg-cyan-500 px-1.5 py-0.5 text-[11px] font-bold text-slate-950 shrink-0">
                {openPollsCount}
              </span>
            )}
          </div>
        </Link>
      </div>
    </div>
  );
}

export function KidHubBackBar({
  title,
  onBack,
}: {
  title: string;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      className="mb-4 flex items-center gap-3"
      data-testid="kid-hub-subview-header"
    >
      <Button
        variant="outline"
        size="sm"
        onClick={onBack}
        data-testid="button-kid-hub-back"
        className="lc-hub-surface gap-1.5 rounded-xl px-3 h-9 text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("common.back", "Zurück")}
      </Button>
      <h2
        className="text-xl font-bold text-white truncate"
        style={{
          fontFamily: "Fredoka, sans-serif",
          textShadow: "0 2px 6px rgba(0,0,0,0.75)",
        }}
      >
        {title}
      </h2>
    </div>
  );
}
