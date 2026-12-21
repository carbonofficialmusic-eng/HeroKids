import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import {
  ChevronRight,
  Coins,
  Gamepad2,
  Info,
  Plus,
  Star,
  Zap,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TOTAL_HIDDEN_STARS, isLegacySkin } from "@shared/skin-config";
import {
  MINIGAMES_CATALOG,
  getSeenUnlockedMinigameCount,
  getUnlockedMinigames,
} from "@/lib/minigames-config";
import { getKidHubV2HeroUrl } from "@/lib/kid-starter-media";
import { getAvatarUrl } from "@/lib/skins";
import { LEGACY_WINNER_MEDAL_URL } from "@/components/legacy-finale/legacy-winner-medal";
import { isLegacyWinner, useLegacyFinaleStatus } from "@/hooks/useLegacyFinale";
import type { KidHubV2JoinableReward, KidHubV2SubView } from "@/components/kid-hub-v2-home";
import familyGoalsIcon from "@assets/family-goals-icon.png";
import "@/styles/kid-hub-v2.css";
import "@/styles/parent-hub-v2-light.css";
import "@/styles/legacy-gold.css";

export interface ParentHubV2HomeProps {
  memberId: string;
  displayName: string;
  memberColor: string;
  activeSkinId: string;
  avatarUrl?: string | null;
  useCustomAvatar?: boolean | null;
  updatedAt?: string | Date | null;
  starsFound: number;
  totalPoints: number;
  totalEarned: number;
  showMinigames: boolean;
  showLeaderboard: boolean;
  pendingTaskApprovalsCount: number;
  pendingRewardsCount: number;
  totalPendingApprovalsCount: number;
  joinableRewards?: KidHubV2JoinableReward[];
  onJoinReward?: (sharedId: string) => void;
  isJoiningReward?: boolean;
  onEditProfile: () => void;
  onSelectView: (view: KidHubV2SubView) => void;
  onCreateTask: () => void;
  onCreateReward: () => void;
  onSendPoints: () => void;
}

export function ParentHubV2Home({
  memberId,
  displayName,
  memberColor,
  activeSkinId,
  avatarUrl,
  useCustomAvatar,
  updatedAt,
  starsFound,
  totalPoints,
  totalEarned,
  showMinigames,
  showLeaderboard,
  pendingTaskApprovalsCount,
  pendingRewardsCount,
  totalPendingApprovalsCount,
  joinableRewards = [],
  onJoinReward,
  isJoiningReward = false,
  onEditProfile,
  onSelectView,
  onCreateTask,
  onCreateReward,
  onSendPoints,
}: ParentHubV2HomeProps) {
  const { t } = useTranslation();
  const { data: legacyFinaleStatus } = useLegacyFinaleStatus();
  const isWinner = isLegacyWinner(legacyFinaleStatus, memberId);
  const [cutoutFailed, setCutoutFailed] = useState(false);
  const [joinInfoItem, setJoinInfoItem] = useState<KidHubV2JoinableReward | null>(null);

  useEffect(() => {
    setCutoutFailed(false);
  }, [activeSkinId]);

  const heroUrl = !cutoutFailed ? getKidHubV2HeroUrl(activeSkinId) : null;
  const isLegacyHero = Boolean(heroUrl) && isLegacySkin(activeSkinId);
  const fallbackAvatarSrc = getAvatarUrl(
    activeSkinId,
    avatarUrl,
    useCustomAvatar ?? undefined,
    updatedAt ?? undefined,
  );

  const unlockedGamesCount = getUnlockedMinigames(
    MINIGAMES_CATALOG,
    starsFound,
  ).length;
  const totalGamesCount = MINIGAMES_CATALOG.length;
  const canShowGames = showMinigames && unlockedGamesCount > 0;
  const hasNewGame =
    canShowGames &&
    unlockedGamesCount > getSeenUnlockedMinigameCount(memberId);

  const starProgressPct = Math.min(
    100,
    Math.max(4, Math.round((starsFound / TOTAL_HIDDEN_STARS) * 100)),
  );
  const gamesProgressPct = Math.min(
    100,
    Math.max(6, Math.round((unlockedGamesCount / totalGamesCount) * 100)),
  );

  const secondaryGridClass = showLeaderboard ? "grid-cols-3 gap-2.5" : "grid-cols-2 gap-2.5";

  const approvalsSubtitle =
    totalPendingApprovalsCount > 0
      ? t("parentHubV2.reviewTasksCount", {
          count: totalPendingApprovalsCount,
          defaultValue:
            totalPendingApprovalsCount === 1
              ? "1 Prüfung offen"
              : `${totalPendingApprovalsCount} Prüfungen offen`,
        })
      : t("parentHubV2.reviewTasks", "Aufgaben prüfen");

  return (
    <div
      className="lc-v2-root lc-parent-v2-home mx-auto w-full max-w-xl pb-4"
      data-testid="parent-hub-v2-home"
    >
      {/* 1. Personal Avatar Area — mirrors Kid Dashboard V2 */}
      <div
        className="relative flex items-center justify-between pt-1 pb-0 min-h-[118px]"
        data-testid="parent-hub-v2-avatar-area"
      >
        <button
          type="button"
          onClick={onEditProfile}
          aria-label={t("profile.editProfile", "Profil bearbeiten")}
          data-testid="button-parent-hub-v2-avatar"
          className="relative z-10 -mb-5 ml-1 flex h-[134px] min-w-[124px] max-w-[240px] w-auto shrink-0 items-end justify-center overflow-visible cursor-pointer active:scale-95 transition-transform focus:outline-none"
        >
          {heroUrl && isLegacyHero ? (
            <span
              className="lc-legacy-gold"
              data-skin={activeSkinId}
              data-testid="legacy-gold-parent-hub-v2-cutout"
            >
              <img
                src={heroUrl}
                alt={displayName}
                fetchPriority="high"
                decoding="async"
                onError={() => setCutoutFailed(true)}
                data-testid="img-parent-hub-v2-cutout"
              />
            </span>
          ) : heroUrl ? (
            <img
              src={heroUrl}
              alt={displayName}
              fetchPriority="high"
              decoding="async"
              onError={() => setCutoutFailed(true)}
              data-testid="img-parent-hub-v2-cutout"
              className="max-h-[134px] max-w-[240px] w-auto h-auto object-contain object-bottom"
            />
          ) : (
            <Avatar
              className="mb-4 h-24 w-24 shadow-xl"
              style={{
                borderWidth: "4px",
                borderStyle: "solid",
                borderColor: memberColor,
              }}
              data-testid="avatar-parent-hub-v2-fallback"
            >
              <AvatarImage src={fallbackAvatarSrc} alt={displayName} />
              <AvatarFallback
                style={{ backgroundColor: memberColor }}
                className="text-3xl font-bold text-white"
              >
                {displayName[0]}
              </AvatarFallback>
            </Avatar>
          )}
        </button>

        <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 flex justify-center px-24">
          <h1
            className="lc-v2-hero-name px-3 py-2 text-[30px] font-bold leading-tight truncate"
            data-testid="text-parent-hub-v2-name"
          >
            {displayName}
          </h1>
        </div>

        {isWinner && (
          <div
            className="relative z-10 mr-3 flex shrink-0 items-center justify-center"
            data-testid={`parent-hub-v2-winner-medal-${memberId}`}
          >
            <img
              src={LEGACY_WINNER_MEDAL_URL}
              alt={t("legacyFinale.medalAlt", "Gewinner-Medaille")}
              title={t("legacyFinale.medalAlt", "Gewinner-Medaille")}
              draggable={false}
              className="h-16 w-auto object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
            />
          </div>
        )}
      </div>

      {/* 2. Top Counter Strip: Legacy-Sterne | Minispiele (conditional) | Deine Punkte */}
      <div
        className={`relative z-0 grid gap-2.5 ${canShowGames ? "grid-cols-3" : "grid-cols-2"}`}
        data-testid="parent-hub-v2-counters"
      >
        <Link href="/skins" className="block" data-testid="parent-hub-v2-stat-stars" data-tour="tour-skins">
          <div className="lc-v2-glass lc-v2-counter flex h-full flex-col items-center justify-between px-2.5 py-2.5 text-center cursor-pointer">
            <Star className="lc-p2-stat-icon-star h-7 w-7 fill-amber-400 text-amber-300 drop-shadow-[0_2px_8px_rgba(251,191,36,0.55)]" />
            <div className="leading-tight">
              <div
                className="lc-v2-text-shadow lc-p2-stat-value text-[22px] font-bold text-amber-200 tabular-nums"
                style={{ fontFamily: "Fredoka, sans-serif" }}
                data-testid="text-parent-stars-header"
              >
                {starsFound}/{TOTAL_HIDDEN_STARS}
              </div>
              <div className="lc-v2-text-shadow lc-p2-stat-label text-[11px] font-medium text-white/90 truncate">
                {t("kidHubV2.legacyStars", "Legacy-Sterne")}
              </div>
            </div>
            <div className="lc-v2-progress-track mt-1">
              <div
                className="lc-p2-progress-stars h-full rounded-full bg-gradient-to-r from-amber-300 to-yellow-400"
                style={{ width: `${starProgressPct}%` }}
              />
            </div>
          </div>
        </Link>

        {canShowGames && (
          <Link href="/minigames" className="block" data-testid="parent-hub-v2-stat-games">
            <div className="lc-v2-glass lc-v2-counter relative flex h-full flex-col items-center justify-between px-2.5 py-2.5 text-center cursor-pointer">
              <Gamepad2 className="lc-p2-stat-icon-games h-7 w-7 text-cyan-300 drop-shadow-[0_2px_8px_rgba(34,211,238,0.55)]" />
              <div className="leading-tight">
                <div
                  className="lc-v2-text-shadow lc-p2-stat-value text-[22px] font-bold text-cyan-300 tabular-nums"
                  style={{ fontFamily: "Fredoka, sans-serif" }}
                >
                  {unlockedGamesCount}/{totalGamesCount}
                </div>
                <div className="lc-v2-text-shadow lc-p2-stat-label text-[11px] font-medium text-white/90 truncate">
                  {t("minigames.title", "Minispiele")}
                </div>
              </div>
              <div className="lc-v2-progress-track mt-1">
                <div
                  className="lc-p2-progress-games h-full rounded-full bg-gradient-to-r from-cyan-300 to-sky-400"
                  style={{ width: `${gamesProgressPct}%` }}
                />
              </div>
              {hasNewGame && (
                <span
                  data-testid="badge-parent-minigames-new"
                  className="absolute -top-2 -right-1.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow"
                >
                  {t("minigames.newBadge", "Neu")}
                </span>
              )}
            </div>
          </Link>
        )}

        <div
          className="lc-v2-glass lc-v2-counter flex h-full flex-col items-center justify-between px-2.5 py-2.5 text-center"
          data-testid="parent-hub-v2-stat-points"
        >
          <Coins className="lc-p2-stat-icon-coins h-7 w-7 text-amber-300 drop-shadow-[0_2px_8px_rgba(251,191,36,0.55)]" />
          <div className="leading-tight">
            <div
              className="lc-v2-text-shadow lc-p2-stat-value text-[22px] font-bold text-amber-200 tabular-nums"
              style={{ fontFamily: "Fredoka, sans-serif" }}
              data-testid="text-parent-available"
            >
              {totalPoints.toLocaleString()}
            </div>
            <div className="lc-v2-text-shadow lc-p2-stat-label text-[11px] font-medium text-white/90 truncate">
              {t("kidHubV2.yourPoints", "Deine Punkte")}
            </div>
          </div>
          <div
            className="lc-v2-text-shadow lc-p2-stat-sublabel text-[10px] font-medium text-white/80 truncate tabular-nums"
            data-testid="text-parent-total-earned"
          >
            {totalEarned.toLocaleString()} {t("kidHubV2.totalLabel", "gesamt")}
          </div>
        </div>
      </div>

      {/* 3. Primary Hero Cards: Aufgaben & Belohnungen (each has TWO independent sibling <button> zones, NEVER nested) */}
      <div className="grid grid-cols-2 gap-3" data-testid="parent-hub-v2-hero-row">
        {/* Left Hero: Aufgaben */}
        <div
          className="lc-v2-glass lc-v2-hero-card lc-v2-hero-tasks flex flex-col justify-between p-3 text-center"
          data-testid="parent-hub-v2-card-tasks"
        >
          {pendingTaskApprovalsCount > 0 && (
            <span
              data-testid="parent-hub-v2-badge-tasks"
              className="pointer-events-none absolute top-2.5 right-2.5 z-10 flex h-6 min-w-6 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-extrabold text-white shadow"
            >
              {pendingTaskApprovalsCount}
            </span>
          )}
          <button
            type="button"
            onClick={() => onSelectView("tasks")}
            data-testid="parent-hub-v2-tile-tasks"
            className="flex flex-1 flex-col items-center justify-center gap-2 pb-2 cursor-pointer focus:outline-none"
          >
            <img
              src="/nav-icons/clipboard.png"
              alt=""
              className="h-24 w-24 object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.38)]"
            />
            <span
              className="lc-v2-text-shadow lc-p2-hero-title-tasks text-[22px] font-bold text-white leading-none"
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {t("kidDashboard.tasks", "Aufgaben")}
            </span>
          </button>

          <button
            type="button"
            onClick={onCreateTask}
            data-testid="parent-hub-v2-add-task"
            data-tour="tour-add-task"
            className="lc-v2-create-pill lc-v2-create-pill-cyan mx-auto flex min-h-[34px] w-full items-center justify-center gap-1 rounded-full px-3 py-1 text-[12px] font-bold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 shrink-0 stroke-[2.75]" />
            <span className="truncate">{t("dashboard.addTask", "Aufgabe")}</span>
          </button>
        </div>

        {/* Right Hero: Belohnungen */}
        <div
          className="lc-v2-glass lc-v2-hero-card lc-v2-hero-rewards flex flex-col justify-between p-3 text-center"
          data-testid="parent-hub-v2-card-rewards"
          data-tour="tour-rewards-board"
        >
          {pendingRewardsCount > 0 && (
            <span
              data-testid="parent-hub-v2-badge-rewards"
              className="pointer-events-none absolute top-2.5 right-2.5 z-10 flex h-6 min-w-6 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-extrabold text-white shadow"
            >
              {pendingRewardsCount}
            </span>
          )}
          <button
            type="button"
            onClick={() => onSelectView("rewards")}
            data-testid="parent-hub-v2-tile-rewards"
            className="flex flex-1 flex-col items-center justify-center gap-2 pb-2 cursor-pointer focus:outline-none"
          >
            <img
              src="/nav-icons/shop.png"
              alt=""
              className="h-24 w-24 object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.38)]"
            />
            <span
              className="lc-v2-text-shadow lc-p2-hero-title-rewards text-[22px] font-bold text-white leading-none"
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {t("kidDashboard.rewards", "Belohnungen")}
            </span>
          </button>

          <button
            type="button"
            onClick={onCreateReward}
            data-testid="parent-hub-v2-add-reward"
            data-tour="tour-add-reward"
            className="lc-v2-create-pill lc-v2-create-pill-gold mx-auto flex min-h-[34px] w-full items-center justify-center gap-1 rounded-full px-3 py-1 text-[12px] font-bold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 shrink-0 stroke-[2.75]" />
            <span className="truncate">{t("dashboard.addReward", "Belohnung")}</span>
          </button>
        </div>
      </div>

      {/* 3b. Conditional Mitmachen Card(s) — shown directly above Genehmigungen ONLY when shared rewards exist */}
      {joinableRewards.length > 0 && (
        <div className="space-y-2.5" data-testid="parent-hub-v2-join-section">
          {joinableRewards.map((item) => (
            <div
              key={item.id}
              data-testid={`parent-hub-v2-join-card-${item.id}`}
              className="lc-v2-join-card relative px-3.5 py-3 flex flex-col gap-2.5"
            >
              {item.rewardDescription?.trim() && (
                <button
                  type="button"
                  onClick={() => setJoinInfoItem(item)}
                  aria-label={t("common.details", "Details")}
                  data-testid={`button-parent-v2-join-info-${item.id}`}
                  className="lc-p2-join-info-btn absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/15 border border-blue-200/40 text-blue-100 hover:bg-white/25 transition-colors cursor-pointer"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              )}
              <div className={`flex items-center gap-3 min-w-0${item.rewardDescription?.trim() ? " pr-8" : ""}`}>
                <img
                  src="/nav-icons/join-rewards.png"
                  alt=""
                  className="h-12 w-12 object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)] shrink-0"
                />
                <div className="min-w-0 leading-tight">
                  <div
                    className="lc-v2-text-shadow lc-p2-join-title text-[19px] font-bold text-white truncate"
                    style={{ fontFamily: "Fredoka, sans-serif" }}
                  >
                    {t("kidDashboard.joinableRewards", "Mitmachen")}
                  </div>
                  <div className="lc-v2-text-shadow lc-p2-join-sub text-[12px] text-blue-100/95 truncate">
                    {item.initiatorName
                      ? `${item.initiatorName}: ${item.rewardTitle}`
                      : item.rewardTitle}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                  <span className="lc-v2-join-pill rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums whitespace-nowrap">
                    {item.originalPointsSpent} {t("common.points", "Punkte")}
                  </span>
                  <span className="lc-v2-join-pill rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap">
                    {t("kidDashboard.participants", {
                      count: item.participantCount,
                      defaultValue: `${item.participantCount} Teilnehmer`,
                    })}
                  </span>
                </div>

                {item.hasJoined ? (
                  <span className="lc-p2-join-joined-badge shrink-0 rounded-full bg-emerald-500/25 border border-emerald-400/70 px-3 py-1 text-[12px] font-bold text-emerald-200">
                    {t("kidDashboard.shared", "Dabei!")}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={isJoiningReward || !item.canAfford}
                    onClick={() => onJoinReward?.(item.id)}
                    data-testid={`button-parent-v2-join-${item.id}`}
                    className={`shrink-0 rounded-full px-4 py-1 text-[12px] font-bold text-white transition-transform cursor-pointer ${
                      item.canAfford
                        ? "lc-v2-join-cta"
                        : "bg-slate-600/60 border border-white/20 text-white/70 cursor-not-allowed"
                    }`}
                    style={{ fontFamily: "Fredoka, sans-serif" }}
                  >
                    {item.canAfford
                      ? `${t("kidDashboard.joinableRewards", "Mitmachen")}!`
                      : `${item.pointsPerPerson} ${t("common.points", "Punkte")}`}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Full-Width Violet Genehmigungen Bar */}
      <Link href="/approvals" className="block" data-testid="parent-hub-v2-tile-approvals" data-tour="tour-approvals">
        <div
          className={`lc-v2-approvals-bar flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer${
            totalPendingApprovalsCount > 0 ? " lc-v2-approvals-bar--pending" : ""
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/nav-icons/clipboard.png"
              alt=""
              className="h-12 w-12 -my-1 object-contain drop-shadow-[0_4px_12px_rgba(168,85,247,0.45)] shrink-0"
            />
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-2">
                <span
                  className="lc-v2-text-shadow lc-p2-approvals-title text-[19px] font-bold text-white truncate"
                  style={{ fontFamily: "Fredoka, sans-serif" }}
                >
                  {t("dashboard.approvals", "Genehmigungen")}
                </span>
                {totalPendingApprovalsCount > 0 && (
                  <span
                    data-testid="parent-hub-v2-approvals-badge"
                    className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-extrabold text-white shadow"
                  >
                    {totalPendingApprovalsCount}
                  </span>
                )}
              </div>
              <div className="lc-p2-approvals-pill mt-0.5 inline-flex items-center rounded-full bg-slate-950/35 border border-purple-200/35 px-2.5 py-0.5 text-[11px] font-semibold text-purple-100">
                {approvalsSubtitle}
              </div>
            </div>
          </div>
          <ChevronRight className="lc-p2-approvals-chevron h-5 w-5 text-white/90 shrink-0" />
        </div>
      </Link>

      {/* 5. Two Medium Quick-Action Buttons: Punkte senden (orange) & Familienziele (cyan) */}
      <div className="grid grid-cols-2 gap-2.5" data-testid="parent-hub-v2-quick-row">
        <button
          type="button"
          onClick={onSendPoints}
          data-testid="parent-hub-v2-send-points"
          data-tour="tour-send-points"
          className="lc-v2-quick-btn lc-v2-quick-orange flex items-center justify-center gap-2 px-3 py-2.5 text-white font-bold cursor-pointer"
          style={{ fontFamily: "Fredoka, sans-serif" }}
        >
          <Zap className="lc-p2-quick-orange-icon h-4 w-4 shrink-0 fill-amber-200 text-amber-100" />
          <span className="lc-v2-text-shadow text-[14px] truncate">
            {t("dashboard.sendPoints", "Punkte senden")}
          </span>
        </button>

        <Link href="/family-goals" className="block min-w-0" data-testid="parent-hub-v2-family-goals" data-tour="tour-family-goals">
          <div
            className="lc-v2-quick-btn lc-v2-quick-cyan flex h-full items-center justify-center gap-2 px-3 py-2.5 text-white font-bold cursor-pointer"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            <img
              src={familyGoalsIcon}
              alt=""
              className="h-6 w-6 object-contain shrink-0 drop-shadow-sm"
            />
            <span className="lc-v2-text-shadow lc-p2-quick-cyan-text text-[14px] truncate">
              {t("dashboard.familyGoals", "Familienziele")}
            </span>
          </div>
        </Link>
      </div>

      {/* 6. Compact Secondary Navigation Row (auto-reflows without empty gaps) */}
      <div
        className={`grid ${secondaryGridClass}`}
        data-testid="parent-hub-v2-bottom-row"
      >
        <button
          type="button"
          onClick={() => onSelectView("pinboard")}
          data-testid="parent-hub-v2-tile-pinboard"
          data-tour="tour-pinboard"
          className="lc-v2-glass lc-v2-bottom-card flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-center cursor-pointer"
        >
          <img
            src="/nav-icons/pinboard.png"
            alt=""
            className="h-9 w-9 object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.4)]"
          />
          <span
            className="lc-v2-text-shadow lc-p2-bottom-label text-[11px] font-bold text-white leading-tight truncate max-w-full"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {t("pinboard.title", "Pinnwand")}
          </span>
        </button>

        {showLeaderboard && (
          <button
            type="button"
            onClick={() => onSelectView("leaderboard")}
            data-testid="parent-hub-v2-tile-leaderboard"
            className="lc-v2-glass lc-v2-bottom-card flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-center cursor-pointer"
          >
            <img
              src="/nav-icons/trophy.png"
              alt=""
              className="h-9 w-9 object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.4)]"
            />
            <span
              className="lc-v2-text-shadow lc-p2-bottom-label text-[11px] font-bold text-white leading-tight truncate max-w-full"
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {t("leaderboard.title", "Bestenliste")}
            </span>
          </button>
        )}

        <Link href="/my-achievements" className="block min-w-0" data-testid="parent-hub-v2-tile-bonus" data-tour="tour-bonus-rewards">
          <div className="lc-v2-glass lc-v2-bottom-card flex h-full flex-col items-center justify-center gap-1 px-1 py-2 text-center cursor-pointer">
            <img
              src="/nav-icons/bonus.png"
              alt=""
              className="h-9 w-9 object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.4)]"
            />
            <span
              className="lc-v2-text-shadow lc-p2-bottom-label text-[11px] font-bold text-white leading-tight truncate max-w-full"
              style={{ fontFamily: "Fredoka, sans-serif" }}
            >
              {t("kidHubV2.bonusShort", "Bonus")}
            </span>
          </div>
        </Link>
      </div>

      <Dialog open={!!joinInfoItem} onOpenChange={(open) => { if (!open) setJoinInfoItem(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Fredoka, sans-serif" }}>
              {joinInfoItem?.rewardTitle}
            </DialogTitle>
          </DialogHeader>
          {joinInfoItem?.initiatorName && (
            <p className="text-xs font-semibold text-muted-foreground">
              {t("kidDashboard.with", "Mit")} {joinInfoItem.initiatorName}
            </p>
          )}
          <p
            className="text-sm leading-relaxed whitespace-pre-wrap"
            data-testid="text-parent-v2-join-info-description"
          >
            {joinInfoItem?.rewardDescription}
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
