import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ChevronRight, Gamepad2, Star, Coins } from "lucide-react";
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

const SURFACE_CARD =
  "rounded-[20px] border bg-card/90 dark:bg-[#152842]/92 backdrop-blur-md shadow-md transition-all hover-elevate active:scale-[0.98]";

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

  const taskSubline =
    pendingTasksCount > 0
      ? t("kidHub.waitingApproval", {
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
      className="mx-auto w-full max-w-xl space-y-3 pb-6"
      data-testid="kid-hub-home"
    >
      {/* Top Status Strip: Stars, Games (same visibility logic), Points (verfügbar + total verdient) */}
      <div
        className={`grid gap-2 ${canShowGames ? "grid-cols-3" : "grid-cols-2"}`}
        data-testid="kid-hub-status-row"
      >
        <Link href="/skins" data-testid="kid-hub-stat-stars">
          <div
            className={`${SURFACE_CARD} flex h-full items-center justify-center gap-2 border-yellow-400/60 px-2.5 py-2.5 cursor-pointer`}
          >
            <Star className="h-5 w-5 sm:h-6 sm:w-6 fill-yellow-400 text-yellow-400 shrink-0" />
            <div className="min-w-0 leading-tight">
              <div
                className="text-sm sm:text-base font-bold text-foreground tabular-nums"
                style={{ fontFamily: "Fredoka, sans-serif" }}
              >
                {starsFound}/{TOTAL_HIDDEN_STARS}
              </div>
              <div className="text-[11px] text-muted-foreground truncate">
                {t("common.stars", "Sterne")}
              </div>
            </div>
          </div>
        </Link>

        {canShowGames && (
          <Link href="/minigames" data-testid="kid-hub-stat-games">
            <div
              className={`${SURFACE_CARD} relative flex h-full items-center justify-center gap-2 border-cyan-400/75 px-2.5 py-2.5 cursor-pointer`}
            >
              <Gamepad2 className="h-5 w-5 sm:h-6 sm:w-6 text-cyan-500 dark:text-cyan-400 shrink-0" />
              <div className="min-w-0 leading-tight">
                <div
                  className="text-sm sm:text-base font-bold text-foreground tabular-nums"
                  style={{ fontFamily: "Fredoka, sans-serif" }}
                >
                  {unlockedGamesCount}/{totalGamesCount}
                </div>
                <div className="text-[11px] text-muted-foreground truncate">
                  {t("minigames.title", "Spiele")}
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
          className={`${SURFACE_CARD} flex h-full items-center justify-center gap-2 border-amber-400/45 px-2.5 py-2`}
          data-testid="kid-hub-stat-points"
        >
          <Coins className="h-5 w-5 text-amber-500 dark:text-amber-400 shrink-0 hidden sm:block" />
          <div className="min-w-0 text-center sm:text-left leading-tight">
            <div className="flex items-baseline justify-center sm:justify-start gap-1">
              <span
                className="text-sm sm:text-base font-bold text-foreground tabular-nums"
                style={{ fontFamily: "Fredoka, sans-serif" }}
                data-testid="text-available-points"
              >
                {totalPoints.toLocaleString()}
              </span>
              <span className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
                {t("kidDashboard.available")}
              </span>
            </div>
            <div
              className="text-[10px] text-muted-foreground truncate tabular-nums"
              data-testid="text-total-earned"
            >
              {totalEarned.toLocaleString()} {t("kidDashboard.totalEarned")}
            </div>
          </div>
        </div>
      </div>

      {/* Primary Hero Row: Tasks & Rewards */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onSelectView("tasks")}
          data-testid="kid-hub-tile-tasks"
          className={`${SURFACE_CARD} flex flex-col items-center justify-center gap-2 border-cyan-400/55 dark:border-cyan-400/50 px-3 py-5 text-center cursor-pointer`}
        >
          <img
            src="/nav-icons/clipboard.png"
            alt=""
            className="h-16 w-16 sm:h-20 sm:w-20 object-contain drop-shadow-sm"
          />
          <span
            className="text-lg sm:text-xl font-bold text-foreground leading-tight"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {t("kidDashboard.tasks")}
          </span>
          <span className="rounded-full bg-cyan-500/12 border border-cyan-500/30 px-2.5 py-0.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
            {taskSubline}
          </span>
        </button>

        <Link href="/rewards-board" data-testid="kid-hub-tile-rewards">
          <div
            className={`${SURFACE_CARD} flex h-full flex-col items-center justify-center gap-2 border-amber-400/60 dark:border-amber-400/50 px-3 py-5 text-center cursor-pointer`}
          >
            <img
              src="/nav-icons/shop.png"
              alt=""
              className="h-16 w-16 sm:h-20 sm:w-20 object-contain drop-shadow-sm"
            />
            <span
              className="text-lg sm:text-xl font-bold text-foreground leading-tight"
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {t("kidDashboard.rewards")}
            </span>
            <span className="rounded-full bg-amber-500/12 border border-amber-500/30 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
              {rewardSubline}
            </span>
          </div>
        </Link>
      </div>

      {/* Full-Width Bar: Schatztruhe */}
      <Link href="/my-rewards" data-testid="kid-hub-tile-treasure">
        <div
          className={`${SURFACE_CARD} flex items-center justify-between gap-3 border-amber-400/45 px-4 py-3 cursor-pointer`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/nav-icons/chest.png"
              alt=""
              className="h-11 w-11 object-contain drop-shadow-sm shrink-0"
            />
            <span
              className="text-lg font-bold text-foreground truncate"
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {t("kidDashboard.myRewards")}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {activeTreasureCount > 0 && (
              <span className="rounded-full bg-amber-500/15 border border-amber-500/35 px-2 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                {activeTreasureCount}
              </span>
            )}
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </div>
        </div>
      </Link>

      {/* Secondary 2-Column Launcher Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onSelectView("join")}
          data-testid="kid-hub-tile-join"
          className={`${SURFACE_CARD} relative flex items-center gap-2.5 border-border/70 dark:border-[#729dc6]/30 px-3 py-3 text-left cursor-pointer`}
        >
          <img
            src="/nav-icons/join-rewards.png"
            alt=""
            className="h-10 w-10 object-contain shrink-0"
          />
          <span
            className="text-sm sm:text-base font-bold text-foreground leading-tight"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {t("kidDashboard.joinRewards", "Mitmachen")}
          </span>
          {joinableRewardsCount > 0 && (
            <span className="ml-auto rounded-full bg-blue-500 px-1.5 py-0.5 text-[11px] font-bold text-white">
              {joinableRewardsCount}
            </span>
          )}
        </button>

        {canShowGames && (
          <Link href="/minigames" data-testid="kid-hub-tile-minigames">
            <div
              className={`${SURFACE_CARD} relative flex h-full items-center gap-2.5 border-border/70 dark:border-[#729dc6]/30 px-3 py-3 text-left cursor-pointer`}
            >
              <img
                src="/nav-icons/minigames.png"
                alt=""
                className="h-10 w-10 object-contain shrink-0"
              />
              <span
                className="text-sm sm:text-base font-bold text-foreground leading-tight"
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
          className={`${SURFACE_CARD} flex items-center gap-2.5 border-border/70 dark:border-[#729dc6]/30 px-3 py-3 text-left cursor-pointer`}
        >
          <img
            src="/nav-icons/pinboard.png"
            alt=""
            className="h-10 w-10 object-contain shrink-0"
          />
          <span
            className="text-sm sm:text-base font-bold text-foreground leading-tight"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {t("pinboard.title", "Pinnwand")}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView("bonuses")}
          data-testid="kid-hub-tile-bonuses"
          className={`${SURFACE_CARD} flex items-center gap-2.5 border-border/70 dark:border-[#729dc6]/30 px-3 py-3 text-left cursor-pointer`}
        >
          <img
            src="/nav-icons/bonus.png"
            alt=""
            className="h-10 w-10 object-contain shrink-0"
          />
          <span
            className="text-sm sm:text-base font-bold text-foreground leading-tight"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {t("kidDashboard.bonusRewards", "Bonus-Belohnungen")}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView("leaderboard")}
          data-testid="kid-hub-tile-leaderboard"
          className={`${SURFACE_CARD} flex items-center gap-2.5 border-border/70 dark:border-[#729dc6]/30 px-3 py-3 text-left cursor-pointer`}
        >
          <img
            src="/nav-icons/trophy.png"
            alt=""
            className="h-10 w-10 object-contain shrink-0"
          />
          <span
            className="text-sm sm:text-base font-bold text-foreground leading-tight"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {t("leaderboard.title", "Bestenliste")}
          </span>
        </button>

        <Link href="/family-goals" data-testid="kid-hub-tile-goals">
          <div
            className={`${SURFACE_CARD} relative flex h-full items-center gap-2.5 border-border/70 dark:border-[#729dc6]/30 px-3 py-3 text-left cursor-pointer`}
          >
            <img
              src={familyGoalsIcon}
              alt=""
              className="h-10 w-10 object-contain shrink-0"
            />
            <span
              className="text-sm sm:text-base font-bold text-foreground leading-tight"
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {t("kidDashboard.familyGoals", "Familienziele")}
            </span>
            {openPollsCount > 0 && (
              <span className="ml-auto rounded-full bg-cyan-500 px-1.5 py-0.5 text-[11px] font-bold text-slate-950">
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
        className="gap-1.5 rounded-xl bg-card/85 backdrop-blur-sm border-border/70"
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
