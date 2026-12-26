import { AppLoadingScreen } from "@/components/app-loading-screen";
import "@/styles/desktop-warm-light.css";
import "@/styles/duo-v2-split.css";
import { useDuoUnfolded } from "@/hooks/useDuoUnfolded";
import { FokusParticipants } from "@/components/fokus/fokus-participants";
import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { visibleTaskParticipants } from "@/lib/task-participants";
import { TaskParticipantToggle } from "@/components/task-participant-toggle";
import { kickScrollReset, kickHeaderRepaint, isPhotoUsed, clearPhotoUsed } from "@/lib/cameraUtils";
import { isNativePlatform } from "@/lib/platform";
import { trackEvent } from "@/lib/analytics";
import { scrollFieldIntoView } from "@/lib/keyboard-scroll";
import { getRememberedPushDeviceToken } from "@/lib/push-device-token";
import { Link, useLocation, useSearch } from "wouter";
import confetti from "canvas-confetti";

/** Confetti is a game effect: never in Fokus (html.lc-fokus), unchanged otherwise. */
function celebrate(options: Parameters<typeof confetti>[0]) {
  if (typeof document !== "undefined" && document.documentElement.classList.contains("lc-fokus")) return;
  return confetti(options);
}
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { useMidnightRefresh } from "@/hooks/useMidnightRefresh";
import { useWebSocket } from "@/hooks/useWebSocket";
import { DailyProgressBadge } from "@/components/daily-progress-badge";
import { DailyTaskContributors, type DailyTaskContributor } from "@/components/daily-task-contributors";
import { KidAvailabilityBadge } from "@/components/kid-availability-badge";
import { format, isToday, isTomorrow, parseISO, addDays } from "date-fns";
import { filterKidTasksByDate as filterKidTasksByDateUtil, getKidRecurringAvailabilityDate, formatKidAvailabilityDate } from "@/lib/task-filters";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, ChevronLeft, ChevronRight, Clock, Moon, MessageSquare, RefreshCw, Camera, CalendarDays, Pin, Gem, Hourglass, Lock, LogOut } from "lucide-react";
import { RewardIconDisplay } from "@/lib/reward-icon";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { WinnerAvatar } from "@/components/legacy-finale/legacy-winner-medal";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Gift,
  Star,
  Trophy,
  Flame,
  Info,
  IceCream,
  Gamepad2,
  Film,
  Bike,
  ArrowLeft,
  Zap,
  Sparkles,
  Loader2,
  CheckCircle2,
  Crown,
  MessageCircle,
  Lightbulb,
  Target,
  TrendingUp,
  Calendar,
  Coins,
  Users,
  Share2,
  UserPlus,
  X,
  AlertTriangle,
  ShoppingCart,
  Square,
  CheckSquare,
} from "lucide-react";

import type { User, FamilyMember, Reward, Task, Family, RewardRedemption, FamilyGoal } from "@shared/schema";
import familyGoalsIcon from "@assets/family-goals-icon.png";
import { useFokus } from "@/hooks/use-fokus";
import { Mountain as FokusGoalIcon } from "lucide-react";
import { useFokusDeepLink } from "@/components/fokus/use-fokus-deep-link";
import { FokusAvatar } from "@/components/fokus/fokus-avatar";
import { FokusTaskRow, type FokusRowState } from "@/components/fokus/fokus-task-row";
import { FokusMemberShell } from "@/components/fokus/fokus-member-shell";
import { FokusMemberDay, type FokusDayFilter } from "@/components/fokus/fokus-member-day";
import { parseFokusMemberView, type FokusMemberView } from "@/components/fokus/fokus-member-nav";
import { FokusTaskList, matchesFokusListFilter, type FokusListFilter, type FokusListSection } from "@/components/fokus/fokus-task-list";
import { KidBonusRewards } from "@/components/kid-bonus-rewards";
import { queryClient, apiRequest, getDevHeaders } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ProfileMenu } from "@/components/profile-menu";
import { NotificationBell } from "@/components/notification-bell";
import { EditMemberDialog } from "@/components/edit-member-dialog";
import { FokusProfileControl } from "@/components/fokus/fokus-profile-control";
import { SwitchMemberDialog } from "@/components/switch-member-dialog";
import { TaskCompletionDialog } from "@/components/task-completion-dialog";
import { GoalCompletedModal } from "@/components/GoalCompletedModal";
import { RewardRequestDialog } from "@/components/reward-request-dialog";
import { Leaderboard } from "@/components/leaderboard";
import { Pinboard } from "@/components/pinboard";
import { getAvatarUrl } from "@/lib/skins";
import { hasFeature, canUseSharedRewards, type SubscriptionTier } from "@shared/tier-config";
import { STARTER_SKIN_ID, TOTAL_HIDDEN_STARS, isLegacySkin } from "@shared/skin-config";
import { getDueDateWindow, getLocalDateKey, isFixedAppointment, sortFixedAppointments } from "@shared/due-date-policy";
import { isTaskAssignedToMember } from "@shared/task-assignment-visibility";
import { shouldCelebrateTaskSubmission } from "@shared/task-mode";
import logoUrl from "@assets/littlechamps_logo_opt.webp";
import { UpcomingAppointments } from "@/components/upcoming-appointments";
import { ChildStarterBackdrop, ChildStarterHeroes } from "@/components/child-starter-heroes";
import { ParentStartContentGate } from "@/components/parent-start-content-gate";
import { useParentStartOcclusion } from "@/hooks/useParentStartOcclusion";
import { useScrollableStarterLayout } from "@/hooks/useScrollableStarterLayout";
import { ChildStarterCelebration, type ChildStarterSelection } from "@/components/child-starter-celebration";
import { useStartSkin } from "@/hooks/useStartSkin";
import { kidStarterVisible } from "@/lib/kid-starter-gate";
import { familyGoalPreview } from "@/lib/family-goal-preview";
import { FamilyGoalsViewAll } from "@/components/family-goals-view-all";
import "@/components/dashboard-family-goals.css";
import { useFamilyPolls } from "@/hooks/use-family-polls";
import { FamilyPollsSection } from "@/components/family-polls-section";
import { getJoinableRewards } from "@/lib/joinable-rewards";
import { JoinableRewardsGrid, JoinableRewardsIcon } from "@/components/joinable-rewards-grid";
import { KidDashboardViewToggle, KidRewardGrid } from "@/components/kid-dashboard-layout";
import { useMemberDashboardView } from "@/hooks/use-member-dashboard-view";
import { useMinigamesVisibility } from "@/hooks/useMinigamesFeature";
import { MinigamesDashboardBox, MinigamesHeaderPill } from "@/components/minigames/MinigamesDashboardBox";
import { KidHubBackBar, parseKidHubView, type KidHubView } from "@/components/kid-hub-home";
import { KidHubV2Home } from "@/components/kid-hub-v2-home";
import { TREASURE_SEEN_EVENT, countUnseenTreasureRedemptions } from "@/lib/treasure-seen";

// Extended Task type with metadata from API
interface TaskWithMeta extends Task {
  memberHasCompleted?: boolean;
  memberNextAvailableDate?: Date | string | null;
  remainingSlots?: number | null;
  memberCompletionStatus?: "pending" | "approved" | "rejected" | null;
  dailyProgress?: number;
  dailyContributors?: DailyTaskContributor[];
  sharedMemberCompletions?: Array<{
    memberId: string;
    displayName: string;
    avatarUrl: string | null;
    activeSkinId: string | null;
    useCustomAvatar: boolean;
    color: string;
    hasCompleted: boolean;
    status?: "pending" | "approved" | "rejected" | null;
    dailyProgress?: number;
  }>;
  assignedMemberCompletions?: Array<{
    memberId: string;
    displayName: string;
    avatarUrl: string | null;
    activeSkinId: string | null;
    useCustomAvatar: boolean;
    color: string;
    hasCompleted: boolean; // true only when approved
    hasSubmitted: boolean; // true when pending or approved (for UI graying)
    status: "pending" | "approved" | "rejected" | null;
    dailyProgress?: number;
  }>;
}

// Extended RewardRedemption type with sharing details
type RedemptionWithDetails = RewardRedemption & {
  rewardTitle?: string;
  rewardIconEmoji?: string | null;
  sharingStatus: "not_shared" | "sharing_active" | "sharing_finalized";
  originalPointsSpent: number;
};

// Shared reward type with participants
type SharedReward = RedemptionWithDetails & {
  reward: {
    id: string;
    title: string;
    description: string | null;
    pointThreshold: number;
  };
  participants: Array<{
    id: string;
    memberId: string;
    pointsContributed: number;
    joinedAt: string;
    member: {
      id: string;
      displayName: string;
      avatarUrl: string | null;
      activeSkinId: string | null;
      color: string;
    };
  }>;
};

// Achievement definition type for special rewards display
interface AchievementDefinition {
  id: string;
  familyName: string;
  type: "first_weekly_finisher" | "weekly_leaderboard" | "perfect_week" | "lifetime_milestone" | "task_streak";
  slug: string;
  title: string;
  description: string;
  bonusPoints: number;
  rewardType: "points" | "custom";
  customReward: string | null;
  isActive: boolean;
  config: Record<string, any>;
}


// Helper: Get generic icon for tasks
function getTaskIcon(title: string) {
  const lowerTitle = title.toLowerCase();
  if (lowerTitle.includes("lesen") || lowerTitle.includes("read")) return Film;
  if (lowerTitle.includes("spiel") || lowerTitle.includes("play")) return Gamepad2;
  return Star;
}

// Helper: Calculate progress percentage for family goals
function calculateProgress(goal: FamilyGoal): number {
  if (goal.targetPoints === 0) return 0;
  return Math.min((goal.currentPoints / goal.targetPoints) * 100, 100);
}

// Helper: Get current period string (e.g., "2025-W47" for weekly, "2025-11" for monthly)
function getCurrentPeriod(period: "weekly" | "monthly"): string {
  const now = new Date();
  if (period === "weekly") {
    const weekNumber = getWeekNumber(now);
    return `${now.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`;
  } else {
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }
}

// Helper: Get when the next contribution period starts
function getNextContributionDate(contributionPeriod: "weekly" | "monthly"): string {
  const now = new Date();
  if (contributionPeriod === "weekly") {
    // Next Monday
    const daysUntilMonday = (8 - now.getDay()) % 7 || 7;
    const nextMonday = new Date(now);
    nextMonday.setDate(now.getDate() + daysUntilMonday);
    return nextMonday.toLocaleDateString();
  } else {
    // First day of next month
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return nextMonth.toLocaleDateString();
  }
}

// Helper: Get ISO week number
function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

// Helper: Format period for display (moved inside component to use t())
// Note: This is just a stub that returns the period - the actual implementation
// is inside the component where t() is available

// Get color based on progress percentage
function getProgressColor(percentage: number) {
  if (percentage >= 100) return "hsl(142 76% 36%)";
  if (percentage >= 71) return "hsl(142 69% 58%)";
  if (percentage >= 31) return "hsl(38 92% 50%)";
  return "hsl(0 72% 51%)";
}

// Reward Card Component
function RewardCard({
  reward,
  currentPoints,
  member,
  v2Mode = false,
  isGrid = false,
}: {
  reward: Reward;
  currentPoints: number;
  member: FamilyMember;
  v2Mode?: boolean;
  isGrid?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const [showDetails, setShowDetails] = useState(false);
  const { toast } = useToast();
  const percentage =
    reward.pointThreshold > 0
      ? Math.min((currentPoints / reward.pointThreshold) * 100, 100)
      : 100;
  const remaining = Math.max(reward.pointThreshold - currentPoints, 0);
  const isReady = currentPoints >= reward.pointThreshold;
  const progressColor = getProgressColor(percentage);
  const redeemMutation = useMutation({
    mutationFn: async (operationId: string) => {
      const response = await fetch(`/api/rewards/${reward.id}/redeem`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getDevHeaders() },
        body: JSON.stringify({ operationId }),
      });
      if (!response.ok) throw new Error("Failed to redeem reward");
      return response.json();
    },
    onSuccess: () => {
      celebrate({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.6 }
      });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/device-link/session"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions/pending-count"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: t("kidDashboard.error"),
        description: t("kidDashboard.rewardRequestError"),
      });
    },
  });

  const handleRequest = () => {
    if (isReady && !redeemMutation.isPending) {
      redeemMutation.mutate(crypto.randomUUID());
    }
  };

  if (v2Mode) {
    return (
      <div
        data-reward-visual-state={isReady ? "ready" : "locked"}
        data-testid={`card-reward-${reward.id}`}
        className={`lc-v2-dark-card relative rounded-2xl text-white flex flex-col h-full ${isGrid ? "p-2.5" : "p-3.5"}`}
      >
        <div className={isGrid ? "flex flex-col items-center gap-2 text-center pt-1" : "flex items-start gap-3"}>
          <div className={`flex shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-slate-950/45 ${isGrid ? "h-12 w-12 p-1.5" : "h-16 w-16 p-2"}`}>
            <RewardIconDisplay
              icon={reward.iconEmoji}
              imgClassName="w-full h-full object-contain drop-shadow-sm"
              textClassName={isGrid ? "text-2xl leading-none" : "text-4xl leading-none"}
            />
          </div>

          <div className={`min-w-0 flex-1 ${isGrid ? "w-full space-y-1.5" : "space-y-2"}`}>
            <h3
              className={`font-bold leading-snug break-words ${isGrid ? "text-[13px] line-clamp-2" : "text-[16px]"}`}
              data-testid={`text-reward-title-${reward.id}`}
            >
              {reward.title}
            </h3>

            {reward.description && !isGrid && (
              <p className="text-xs text-white/75 leading-relaxed">
                {reward.description}
              </p>
            )}

            <Badge
              variant="outline"
              className={`border-white/25 bg-white/10 text-white font-semibold ${isGrid ? "text-[11px] px-2 py-0" : ""}`}
              data-testid={`badge-reward-points-${reward.id}`}
            >
              {reward.pointThreshold} {t("dashboard.pointsLabel")}
            </Badge>
          </div>
        </div>

        <div className={`mt-auto ${isGrid ? "pt-2.5 space-y-2" : "mt-3 space-y-2.5"}`}>
          <Progress
            value={percentage}
            className={`${isGrid ? "h-1.5" : "h-2"} bg-white/15 [&>div]:bg-gradient-to-r [&>div]:from-cyan-400 [&>div]:to-sky-400`}
          />

          <button
            type="button"
            disabled={!isReady || redeemMutation.isPending}
            onClick={handleRequest}
            data-testid={`button-request-reward-${reward.id}`}
            className={`flex w-full items-center justify-center rounded-full font-bold transition-transform ${
              isGrid ? "min-h-[34px] px-2.5 py-1 text-[11px] leading-tight" : "min-h-[38px] px-4 py-1.5 text-[13px]"
            } ${
              isReady
                ? "lc-v2-shop-cta-ready cursor-pointer active:scale-[0.98]"
                : "lc-v2-reward-cta-locked cursor-not-allowed"
            }`}
          >
            {redeemMutation.isPending
              ? t("dashboard.redeeming")
              : isReady
                ? t("dashboard.redeemNow")
                : t("dashboard.needMorePoints", { count: remaining })}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Card
        className="lc-reward-card p-5 relative overflow-visible"
        data-reward-visual-state={isReady ? "ready" : "locked"}
        data-testid={`card-reward-${reward.id}`}
      >
        <div className="flex items-start gap-4">
          <div className="lc-reward-illustration h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0 p-1.5">
            <RewardIconDisplay icon={reward.iconEmoji} imgClassName="w-full h-full object-contain drop-shadow-sm" textClassName="text-4xl leading-none" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-lg mb-1" data-testid={`text-reward-title-${reward.id}`}>
              {reward.title}
            </h3>
            {reward.description && <p className="text-sm text-muted-foreground mb-2">{reward.description}</p>}
            <Progress value={percentage} className="lc-reward-progress h-2 mb-3" />
            <div className="flex items-center gap-2 mb-3">
              <Badge className="lc-reward-points-badge" variant={isReady ? "default" : "secondary"} data-testid={`badge-reward-points-${reward.id}`}>
                {reward.pointThreshold} {t("dashboard.pointsLabel")}
              </Badge>
            </div>
            <Button
              onClick={handleRequest}
              disabled={!isReady || redeemMutation.isPending}
              size="sm"
              className="lc-redeem-button w-full"
              data-testid={`button-request-reward-${reward.id}`}
            >
              {redeemMutation.isPending
                ? t("dashboard.redeeming")
                : isReady
                  ? t("dashboard.redeemNow")
                  : t("dashboard.needMorePoints", { count: remaining })}
            </Button>
          </div>
        </div>
      </Card>

      {/* Details Dialog */}
      <AlertDialog open={showDetails} onOpenChange={setShowDetails}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-3 text-2xl" style={{ fontFamily: "Fredoka, sans-serif" }}>
              <div className="h-14 w-14 bg-primary/10 rounded-2xl flex items-center justify-center flex-shrink-0 p-1.5">
                <RewardIconDisplay icon={reward.iconEmoji} imgClassName="w-full h-full object-contain drop-shadow-sm" textClassName="text-4xl leading-none" />
              </div>
              {reward.title}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4 pt-4">
                {reward.description && (
                  <div className="text-base text-foreground">
                    <span className="font-semibold block mb-1">{t("kidDashboard.description")}</span>
                    <span className="block">{reward.description}</span>
                  </div>
                )}
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center p-3 bg-muted/50 rounded-xl">
                    <span className="font-semibold">{t("kidDashboard.pointsNeeded")}</span>
                    <Badge variant="secondary" className="text-lg font-bold px-3 py-1">
                      {reward.pointThreshold}
                    </Badge>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-muted/50 rounded-xl">
                    <span className="font-semibold">{t("kidDashboard.yourProgress")}</span>
                    <span className="font-bold" style={{ color: progressColor }}>
                      {Math.round(percentage)}%
                    </span>
                  </div>
                </div>
                
                {!isReady && (
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800">
                    <span className="text-base font-bold flex items-center gap-2">
                      <Zap className="h-5 w-5 text-amber-500" />
                      {t("kidDashboard.pointsUntilReward", { count: remaining })}
                    </span>
                  </div>
                )}
                
                {isReady && (
                  <div className="p-3 bg-green-50 dark:bg-green-950/30 rounded-xl border border-green-200 dark:border-green-800">
                    <span className="text-base font-bold flex items-center gap-2 text-green-600 dark:text-green-400">
                      <Sparkles className="h-5 w-5" />
                      {t("kidDashboard.canRequestNow")}
                    </span>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction data-testid="button-close-details">{t("kidDashboard.close")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// Shopping list section for kid dashboard
function KidShoppingListSection({ taskId, expanded, onToggle }: { taskId: string | number; expanded: boolean; onToggle: () => void }) {
  const queryClient_local = queryClient;
  const { t } = useTranslation();

  const { data: items = [] } = useQuery<any[]>({
    queryKey: ["/api/tasks", taskId, "shopping-items"],
    queryFn: async () => {
      const res = await fetch(`/api/tasks/${taskId}/shopping-items`, { headers: getDevHeaders() });
      if (!res.ok) throw new Error("Failed to fetch shopping items");
      return res.json();
    },
    staleTime: 15000,
  });

  const toggleMutation = useMutation({
    mutationFn: async (itemId: number) => {
      const res = await apiRequest("PATCH", `/api/shopping-items/${itemId}/toggle`);
      return res.json();
    },
    onMutate: async (itemId: number) => {
      await queryClient_local.cancelQueries({ queryKey: ["/api/tasks", taskId, "shopping-items"] });
      const previous = queryClient_local.getQueryData<any[]>(["/api/tasks", taskId, "shopping-items"]);
      queryClient_local.setQueryData(["/api/tasks", taskId, "shopping-items"], (old: any[] = []) =>
        old.map((item) =>
          item.id === itemId
            ? { ...item, completedAt: item.completedAt ? null : new Date().toISOString() }
            : item
        )
      );
      return { previous };
    },
    onError: (_err: any, _itemId: any, context: any) => {
      if (context?.previous) {
        queryClient_local.setQueryData(["/api/tasks", taskId, "shopping-items"], context.previous);
      }
    },
    onSuccess: () => {
      queryClient_local.refetchQueries({ queryKey: ["/api/tasks", taskId, "shopping-items"] });
      queryClient_local.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient_local.invalidateQueries({ queryKey: ["/api/family-members/current"] });
    },
  });

  if (items.length === 0) return null;

  const doneCount = items.filter((it: any) => it.completedAt !== null).length;

  return (
    <div className="w-full space-y-2 text-left" data-testid={`kid-shopping-list-${taskId}`}>
      {/* Collapsible header — always visible */}
      <button
        type="button"
        className="flex items-center gap-1.5 w-full text-left"
        onClick={(e) => { e.stopPropagation(); onToggle(); }}
        data-testid={`kid-shopping-list-toggle-${taskId}`}
      >
        <ShoppingCart className="h-4 w-4 text-primary" />
        <span className="text-sm font-semibold flex-1">
          {doneCount}/{items.length} {t("tasks.shoppingItemsDone", { defaultValue: "Artikel erledigt" })}
        </span>
        <ChevronDown className={`h-4 w-4 text-white/70 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      {expanded && (
        <div className="space-y-1.5">
          {items.map((item: any) => {
            const isDone = item.completedAt !== null;
            return (
              <div
                key={item.id}
                className={`flex items-center gap-2 rounded-xl px-3 py-2 cursor-pointer transition-colors border ${
                  isDone
                    ? "bg-green-500/15 border-green-400/30"
                    : "bg-white/8 border-white/15 hover-elevate"
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!toggleMutation.isPending) toggleMutation.mutate(item.id);
                }}
                data-testid={`kid-shopping-item-${item.id}`}
              >
                {isDone
                  ? <CheckSquare className="h-5 w-5 text-green-400 flex-shrink-0" />
                  : <Square className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                }
                <span className={`text-sm flex-1 min-w-0 font-medium ${isDone ? "line-through text-muted-foreground" : "text-white"}`}
                  style={{ textShadow: "0 1px 3px rgba(0,0,0,0.7)" }}>
                  {item.text}
                </span>
                {isDone && item.completedByMemberName && (
                  <span
                    className="text-xs font-bold px-1.5 py-0.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: item.completedByMemberColor ? `${item.completedByMemberColor}40` : "rgba(255,255,255,0.15)",
                      color: item.completedByMemberColor ?? "rgba(255,255,255,0.8)",
                    }}
                  >
                    {item.completedByMemberName}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Task Card Component
/**
 * Member-specific task state (single source of truth for the kid card and the
 * Fokus day view). Pure: uses only this member's own completion metadata.
 */
export function getKidTaskState(task: TaskWithMeta, memberId: string) {
  // Determine task state based on memberCompletionStatus
  const completionStatus = task.memberCompletionStatus;
  const isPending = completionStatus === "pending";
  const isApproved = completionStatus === "approved";
  const isRejected = completionStatus === "rejected";
  const neverAttempted = completionStatus === null;
  const hasNoSlots = task.remainingSlots !== null && task.remainingSlots !== undefined && task.remainingSlots <= 0;
  const dailyTarget = task.recurrence === "daily" ? (task.dailyTarget || 1) : 1;
  const dailyProgress = Math.min(task.dailyProgress || 0, dailyTarget);
  const isInactive = task.status !== "active";
  
  // Due date availability logic for one-time tasks
  const dueDateInfo = (() => {
    if (!task.dueDate || task.recurrence !== "none") return { notYet: false, expired: false, isLate: false, daysPast: 0 };
    const dateStr = String(task.dueDate).substring(0, 10);
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    const dueDateWindow = getDueDateWindow(dateStr, todayStr);
    
    return {
      notYet: dueDateWindow.notYet,
      expired: dueDateWindow.expired,
      isLate: dueDateWindow.isGraceDay,
      daysPast: Math.max(0, dueDateWindow.daysPastDue),
    };
  })();
  const isDueToday = !!task.dueDate
    && task.recurrence === "none"
    && String(task.dueDate).substring(0, 10) === getLocalDateKey();
  const isScheduledAppointment = !!task.dueDate && task.recurrence === "none";
  // Check if this is a shared task and current member is NOT assigned
  const isSharedTaskNotAssigned = task.isSharedTask && 
    task.sharedMemberIds && 
    task.sharedMemberIds.length > 0 && 
    !task.sharedMemberIds.includes(memberId);
  const isNotAssignedToCurrentMember = !isTaskAssignedToMember(task, memberId);
  
  // Check if all assigned members have completed (for multi-assignment tasks)
  const isTeamTask = task.isSharedTask === true;
  const allAssignedMembersCompleted = isTeamTask && task.assignedMemberCompletions &&
    task.assignedMemberCompletions.length > 1 &&
    task.assignedMemberCompletions.every((m: { hasCompleted: boolean }) => m.hasCompleted);
  
  // Check if all shared task members have completed (for recurring shared tasks graying) - legacy
  const allSharedMembersCompleted = isTeamTask &&
    task.sharedMemberCompletions && 
    task.sharedMemberCompletions.length > 0 &&
    task.sharedMemberCompletions.every((m: { hasCompleted: boolean }) => m.hasCompleted);
  
  // Combined check for all members completed (new or legacy)
  const allMembersCompleted = allAssignedMembersCompleted || allSharedMembersCompleted;

  // Is this a task shared between 2+ people?
  const isMultiMemberSharedTask = isTeamTask &&
    ((task.sharedMemberCompletions && task.sharedMemberCompletions.length > 1) ||
      (task.assignedMemberCompletions && task.assignedMemberCompletions.length > 1));

  // For multi-member tasks, always reflect THIS member's approval state.
  // Other members still being pending must not make an already-approved
  // completion look like it is waiting for parental approval.
  const showAsApproved = isMultiMemberSharedTask ? (isApproved || allMembersCompleted) : isApproved;
  const showAsPending  = isMultiMemberSharedTask ? false : isPending;
  const showAsSubmitted = isMultiMemberSharedTask && isPending;

  // Get assigned member names for message (prefer new style over legacy)
  const assignedMemberNames = task.assignedMemberCompletions?.map(m => m.displayName).join(' & ') || 
    task.sharedMemberCompletions?.map(m => m.displayName).join(' & ') || '';
  
  // Fallback check: if memberHasCompleted is true but status is null, treat as completed
  // This handles edge cases where status might be missing due to data inconsistency
  const hasCompletedWithoutStatus = task.memberHasCompleted && neverAttempted;

  // Check if this is a weekdays task that is unavailable on weekends (Sat=6, Sun=0)
  const todayDow = new Date().getDay();
  const isWeekendUnavailable = task.recurrence === 'weekdays' && (todayDow === 0 || todayDow === 6);

  // Task is actionable ONLY if:
  // 1. Never attempted (completionStatus === null AND !memberHasCompleted) OR rejected (can retry)
  // 2. Task status is active
  // 3. Has available slots (or no slot limit)
  // 4. Is assigned to this member (for shared tasks)
  // 5. Not all assigned members have completed yet
  // NOT actionable if: pending, approved, has completion without status, inactive, no slots, not assigned to shared task, all members completed, due date not yet reached, due date expired, or weekday-only task on a weekend
  const isActionable = (neverAttempted && !hasCompletedWithoutStatus || isRejected) && !isInactive && !hasNoSlots && !isSharedTaskNotAssigned && !isNotAssignedToCurrentMember && !allMembersCompleted && !dueDateInfo.notYet && !dueDateInfo.expired && !isWeekendUnavailable;
  const showDueTodayHighlight = isDueToday && isActionable && !isRejected;
  // Rejected tasks get their own explicit, opaque visual state so they never
  // fade into the skin background. Only this member's own status is used.
  const showAsRejected = isRejected && !showAsApproved && !allMembersCompleted;
  return { completionStatus, isPending, isApproved, isRejected, neverAttempted, hasNoSlots, dailyTarget, dailyProgress, isInactive, dueDateInfo, isDueToday, isScheduledAppointment, isSharedTaskNotAssigned, isNotAssignedToCurrentMember, isTeamTask, allAssignedMembersCompleted, allSharedMembersCompleted, allMembersCompleted, isMultiMemberSharedTask, showAsApproved, showAsPending, showAsSubmitted, assignedMemberNames, hasCompletedWithoutStatus, todayDow, isWeekendUnavailable, isActionable, showDueTodayHighlight, showAsRejected };
}

function TaskCard({
  task,
  member,
  onOpenTaskDialog,
  onCompleteTask,
  isCompleting,
  compact = false,
  variant = "default",
}: {
  task: TaskWithMeta;
  member: FamilyMember;
  onOpenTaskDialog: (task: TaskWithMeta) => void;
  onCompleteTask: (taskId: string) => void;
  isCompleting: boolean;
  compact?: boolean;
  /** "fokus-row": compact Fokus presentation; all guards above still apply. */
  variant?: "default" | "fokus-row";
}) {
  const { t, i18n } = useTranslation();
  const { active: fokusOn } = useFokus();
  const [showDetails, setShowDetails] = useState(false);
  const [shoppingListExpanded, setShoppingListExpanded] = useState(false);
  const [expandedParticipantsFor, setExpandedParticipantsFor] = useState<string | null>(null);
  const participantContext = `${task.id}:${member.id}`;
  const participantsExpanded = expandedParticipantsFor === participantContext;
  const toggleParticipants = () => setExpandedParticipantsFor(
    participantsExpanded ? null : participantContext,
  );
  const visibleAssignedMembers = visibleTaskParticipants(task.assignedMemberCompletions, member.id, participantsExpanded);
  const visibleSharedMembers = visibleTaskParticipants(task.sharedMemberCompletions, member.id, participantsExpanded);

  const { completionStatus, isPending, isApproved, isRejected, neverAttempted, hasNoSlots, dailyTarget, dailyProgress, isInactive, dueDateInfo, isDueToday, isScheduledAppointment, isSharedTaskNotAssigned, isNotAssignedToCurrentMember, isTeamTask, allAssignedMembersCompleted, allSharedMembersCompleted, allMembersCompleted, isMultiMemberSharedTask, showAsApproved, showAsPending, showAsSubmitted, assignedMemberNames, hasCompletedWithoutStatus, todayDow, isWeekendUnavailable, isActionable, showDueTodayHighlight, showAsRejected } = getKidTaskState(task, member.id);
  const submittedMemberStatus = t(
    task.isSharedTask && !task.requiresApproval && !dueDateInfo.isLate
      ? "tasks.memberStatusSubmittedOnly"
      : "tasks.memberStatusSubmitted"
  );
  const scheduledAppointmentText = (() => {
    if (!isScheduledAppointment) return null;
    const dateStr = String(task.dueDate).substring(0, 10);
    const date = new Date(`${dateStr}T12:00:00`);
    if (isNaN(date.getTime())) return null;
    const relativeFormatter = new Intl.RelativeTimeFormat(i18n.language, { numeric: "auto" });
    let dateText: string;
    if (isToday(date)) {
      dateText = relativeFormatter.format(0, "day");
    } else if (isTomorrow(date)) {
      dateText = relativeFormatter.format(1, "day");
    } else {
      dateText = new Intl.DateTimeFormat(i18n.language, {
        day: "numeric",
        month: "long",
      }).format(date);
    }
    const capitalizedDate = dateText.charAt(0).toLocaleUpperCase(i18n.language) + dateText.slice(1);
    return t("tasks.nextDateLabel", { date: capitalizedDate });
  })();

  const availabilityDate = getKidRecurringAvailabilityDate(task);
  const availabilityText = availabilityDate
    ? `${t("tasks.availableAgainLabel")}: ${formatKidAvailabilityDate(availabilityDate, i18n.language)}`
    : null;

  
  const TaskIcon = getTaskIcon(task.title);

  const handleComplete = () => {
    if (!isActionable || isCompleting) return;
    
    // If task requires photo proof, open dialog for photo upload
    if (task.requiresProof) {
      onOpenTaskDialog(task);
    } else {
      // Use the same optimistic page-level mutation as proof submissions so
      // yellow/pending state appears immediately instead of after a refetch.
      onCompleteTask(task.id);
    }
  };
  
  // Display message for different states
  let statusMessage = "";
  let statusColor = "";
  
  if (showAsSubmitted) {
    statusMessage = task.requiresApproval || dueDateInfo.isLate
      ? t("kidDashboard.waitingApproval")
      : (t("kidDashboard.waitingForOthers") || "Warte auf andere Mitglieder…");
    statusColor = task.requiresApproval || dueDateInfo.isLate ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground";
  } else if (showAsPending) {
    statusMessage = t("kidDashboard.waitingApproval");
    statusColor = "text-amber-600 dark:text-amber-400";
  } else if (showAsApproved) {
    statusMessage = t("kidDashboard.completedApproved");
    statusColor = "text-green-600 dark:text-green-400";
  } else if (isRejected) {
    statusMessage = t("kidDashboard.tryAgain");
    statusColor = "text-blue-600 dark:text-blue-400";
  } else if (hasNoSlots) {
    statusMessage = t("kidDashboard.allSlotsTaken");
    statusColor = "text-amber-600 dark:text-amber-400";
  } else if (isInactive) {
    statusMessage = t("kidDashboard.notAvailable");
    statusColor = "text-muted-foreground";
  } else if (isSharedTaskNotAssigned) {
    statusMessage = t("tasks.sharedTaskNotAssigned", { members: assignedMemberNames });
    statusColor = "text-muted-foreground";
  } else if (allSharedMembersCompleted) {
    statusMessage = t("kidDashboard.sharedTaskCompleted");
    statusColor = "text-green-600 dark:text-green-400";
  } else if (dueDateInfo.notYet) {
    statusMessage = t("kidDashboard.notAvailable");
    statusColor = "text-muted-foreground";
  } else if (dueDateInfo.expired) {
    statusMessage = t("tasks.dueDateExpiredTooltip");
    statusColor = "text-destructive";
  } else if (isWeekendUnavailable) {
    statusMessage = t("tasks.weekendUnavailable");
    statusColor = "text-muted-foreground";
  } else if (dueDateInfo.isLate) {
    statusMessage = t("tasks.dueDateLate", { days: dueDateInfo.daysPast });
    statusColor = "text-amber-600 dark:text-amber-400";
  }

  // Fokus compact row: presentation only. Actionability, photo routing and
  // completion all come from the calculations and handleComplete above.
  if (variant === "fokus-row") {
    const rowState: FokusRowState = isActionable
      ? (isRejected ? "retry" : "open")
      : showAsPending || showAsSubmitted
      ? "pending"
      : showAsApproved || allMembersCompleted
      ? "approved"
      : "unavailable";
    return (
      <FokusTaskRow
        taskId={task.id}
        title={task.title}
        points={task.points}
        recurrence={task.recurrence}
        recurrenceDays={(task as any).recurrenceDays ?? null}
        important={!!(task as any).isImportant}
        requiresProof={!!task.requiresProof}
        iconEmoji={task.iconEmoji ?? null}
        state={rowState}
        statusText={statusMessage || availabilityText || undefined}
        dailyProgress={dailyTarget > 1 ? { done: dailyProgress, target: dailyTarget } : null}
        // Shopping lists submit through their existing item-check flow, never
        // through a second button that could skip unfinished list items.
        actionable={isActionable && !(task as any).isShoppingList}
        completing={isCompleting}
        onSubmit={handleComplete}
        metaExtra={[
          scheduledAppointmentText
            ?? (task.dueDate && task.recurrence === "none"
              ? new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "short" }).format(new Date(`${String(task.dueDate).substring(0, 10)}T12:00:00`)) + (task.dueTime ? `, ${task.dueTime}` : "")
              : null),
        ]}
        description={task.description}
        extra={<>
          <FokusParticipants members={task.assignedMemberCompletions?.length ? task.assignedMemberCompletions : task.sharedMemberCompletions ?? []} currentMemberId={member.id} dailyTarget={dailyTarget} />
          {(task as any).isShoppingList ? (
          <KidShoppingListSection taskId={task.id} expanded={shoppingListExpanded} onToggle={() => setShoppingListExpanded(v => !v)} />
          ) : null}
        </>}
      />
    );
  }

  // Compact grid card for shopping list tasks
  if (compact && (task as any).isShoppingList) {
    const borderColor = showAsPending || showAsSubmitted
      ? "border-amber-400/80"
      : showAsApproved
      ? "border-green-500/50"
      : "border-blue-500/30";

    const cardBg = showAsPending || showAsSubmitted
      ? "linear-gradient(135deg, rgba(120,80,5,0.92) 0%, rgba(92,60,3,0.95) 55%, rgba(70,45,2,0.97) 100%)"
      : showAsApproved
      ? "rgba(34,197,94,0.20)"
      : "linear-gradient(135deg, rgba(51,65,85,0.88) 0%, rgba(30,41,59,0.92) 55%, rgba(15,23,42,0.95) 100%)";

    return (
      <div className="min-w-0 active:scale-[0.97] transition-transform duration-150">
        <div
          className={`rounded-2xl border transition-colors min-w-0 w-full cursor-pointer ${borderColor}`}
          style={{ background: cardBg }}
          data-task-visual-state={showAsRejected ? "rejected" : showAsPending || showAsSubmitted ? "submitted" : showAsApproved ? "approved" : "open"}
          data-testid={`task-card-${task.id}`}
          onClick={() => setShoppingListExpanded(v => !v)}
        >
          {/* Header row */}
          <div className="flex items-center gap-2 p-2.5">
            <span className="text-2xl leading-none flex-shrink-0">
              {fokusOn ? <TaskIcon className="h-5 w-5" aria-hidden="true" /> : (task.iconEmoji || "🛒")}
            </span>
            <p className="font-bold text-sm leading-snug line-clamp-2 flex-1 min-w-0 text-white" style={{ fontFamily: "Fredoka, sans-serif", textShadow: "0 1px 3px rgba(0,0,0,0.8)" }}>
              {task.title}
            </p>
            <ChevronDown className={`h-4 w-4 text-white/70 flex-shrink-0 transition-transform ${shoppingListExpanded ? "rotate-180" : ""}`} />
          </div>
          {/* Progress row */}
          {showAsRejected && (
            <div className="px-2.5 pb-2.5 flex flex-col items-start gap-2">
              <div className="lc-rejected-label" data-testid={`status-rejected-${task.id}`}>
                <AlertTriangle className="h-3 w-3" />
                {t("tasks.memberStatusRejected")}
              </div>
              {isActionable && (
                <span className="lc-rejected-retry lc-rejected-retry-compact" data-testid={`button-retry-task-${task.id}`}>
                  <RefreshCw className="h-3 w-3" />
                  {t("kidDashboard.tryAgain")}
                </span>
              )}
            </div>
          )}
          <KidAvailabilityBadge taskId={task.id} text={availabilityText} compact />
          <DailyTaskContributors task={task} compact />
          <div className="px-2.5 pb-2.5">
            <KidShoppingListSection
              taskId={task.id}
              expanded={shoppingListExpanded}
              onToggle={() => setShoppingListExpanded(v => !v)}
            />
          </div>
        </div>
      </div>
    );
  }

  // Standard compact card (non-shopping-list tasks)
  if (compact) {
    const borderColor = showAsApproved || allSharedMembersCompleted
      ? "border-green-500/50"
      : showAsPending || showAsSubmitted
      ? "border-amber-400/80"
      : isRejected
      ? "border-blue-400/40"
      : dueDateInfo.expired
      ? "border-destructive/40"
      : "border-blue-500/30";

    const cardBg = showAsApproved || allSharedMembersCompleted
      ? "rgba(34,197,94,0.20)"
      : showAsPending || showAsSubmitted
      ? "linear-gradient(135deg, rgba(120,80,5,0.92) 0%, rgba(92,60,3,0.95) 55%, rgba(70,45,2,0.97) 100%)"
      : showAsRejected
      ? undefined
      : dueDateInfo.expired
      ? undefined
      : "linear-gradient(135deg, rgba(51,65,85,0.88) 0%, rgba(30,41,59,0.92) 55%, rgba(15,23,42,0.95) 100%)";

    return (
      <div className={`min-w-0 transition-transform duration-150 ${isActionable ? "active:scale-[0.96]" : ""}`}>
        <div
          className={`relative p-2.5 rounded-2xl border transition-colors min-w-0 w-full ${borderColor} ${showDueTodayHighlight ? "lc-task-due-today" : ""} ${isActionable ? "cursor-pointer" : ""} ${!isActionable && !showAsApproved && !allSharedMembersCompleted && !showAsPending && !showAsSubmitted && !isRejected && !dueDateInfo.expired && !dueDateInfo.notYet ? "opacity-70" : ""}`}
          style={cardBg ? { background: cardBg } : undefined}
          data-task-visual-state={showAsRejected ? "rejected" : showAsPending || showAsSubmitted ? "submitted" : showAsApproved || allSharedMembersCompleted ? "approved" : "open"}
          data-testid={`task-card-${task.id}`}
          onClick={isActionable ? handleComplete : undefined}
        >
          {showDueTodayHighlight && (
            <div className="lc-due-today-badge lc-due-today-badge-compact" data-testid={`badge-due-today-${task.id}`}>
              <CalendarDays className="h-3 w-3" />
              {t("tasks.todayBadge")}
            </div>
          )}
          {/* Emoji + title row */}
          <div className="flex items-start gap-2 min-w-0">
            <span className={`text-2xl leading-none flex-shrink-0 mt-0.5 ${isActionable || dueDateInfo.notYet ? "" : "opacity-50"}`}>
              {fokusOn ? <TaskIcon className="h-5 w-5" aria-hidden="true" /> : (task.iconEmoji || "✅")}
            </span>
            <p className="font-bold text-sm leading-snug line-clamp-2 flex-1 min-w-0 text-white" style={{ fontFamily: "Fredoka, sans-serif", textShadow: "0 1px 3px rgba(0,0,0,0.8)" }}>
              {task.title}
            </p>
            {task.requiresProof && isActionable && (
              <Camera className="h-3.5 w-3.5 text-sky-400 flex-shrink-0 mt-0.5" />
            )}
            {(showAsApproved || allSharedMembersCompleted) && (
              <CheckCircle2 className="h-4 w-4 text-green-400 flex-shrink-0 mt-0.5" />
            )}
            {showAsPending && !showAsApproved && (
              <CheckCircle2 className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
            )}
          </div>
          {showAsRejected && (
            <div className="lc-rejected-label mt-1.5" data-testid={`status-rejected-${task.id}`}>
              <AlertTriangle className="h-3 w-3" />
              {t("tasks.memberStatusRejected")}
            </div>
          )}
          {/* Points / status row */}
          <div className="mt-1.5 flex items-center gap-1">
            {isCompleting ? (
              <Loader2 className="h-3 w-3 animate-spin text-primary" />
            ) : showAsRejected && isActionable ? (
              <span className="lc-rejected-retry lc-rejected-retry-compact" data-testid={`button-retry-task-${task.id}`}>
                <RefreshCw className="h-3 w-3" />
                {statusMessage}
              </span>
            ) : statusMessage ? (
              <p className={`text-xs leading-tight truncate ${statusColor}`}>{statusMessage}</p>
            ) : (
              <>
                <Star className="h-3 w-3 fill-amber-400 text-amber-400 flex-shrink-0" />
                <span className="text-xs font-bold text-amber-400">+{task.points}</span>
              </>
            )}
          </div>
          {dailyTarget > 1 && (
            <div className="mt-1">
              <DailyProgressBadge
                displayName={task.dailyContributors !== undefined ? undefined : member.displayName}
                completed={dailyProgress}
                total={dailyTarget}
                testId={`daily-progress-${task.id}`}
              />
            </div>
          )}
          <KidAvailabilityBadge taskId={task.id} text={availabilityText} compact />
        </div>
      </div>
    );
  }

  return (
    <div className={`min-w-0 ${isActionable ? "active:scale-[0.97] transition-transform duration-150" : ""}`}>
      <Card
        className={`relative p-5 transition-colors border-2 rounded-2xl min-w-0 w-full ${showDueTodayHighlight ? "lc-task-due-today" : ""} ${
          isActionable && !isRejected 
            ? "cursor-pointer border-blue-500/30 shadow-lg" 
            : showAsRejected
            ? `lc-task-rejected ${isActionable ? "cursor-pointer" : ""}`
            : showAsApproved 
            ? "border-green-500/20" 
            : showAsSubmitted 
            ? "border-amber-400/50 shadow-md shadow-amber-900/10" 
            : showAsPending 
            ? "border-amber-400/50 shadow-md shadow-amber-900/10" 
            : allSharedMembersCompleted 
            ? "border-green-500/20" 
            : dueDateInfo.expired 
            ? "border-destructive/40" 
            : dueDateInfo.notYet
            ? "lc-kid-scheduled-task border-cyan-400/60 shadow-lg shadow-cyan-900/15"
            : "border-blue-500/20 opacity-70"
        }`}
        style={{
          background:
            isActionable && !isRejected
              ? "linear-gradient(135deg, rgba(51,65,85,0.88) 0%, rgba(30,41,59,0.92) 55%, rgba(15,23,42,0.95) 100%)"
              : showAsRejected
              ? undefined
              : showAsApproved || allSharedMembersCompleted
              ? "rgba(34,197,94,0.20)"
              : showAsSubmitted || showAsPending
              ? "linear-gradient(135deg, rgba(120,80,5,0.92) 0%, rgba(92,60,3,0.95) 55%, rgba(70,45,2,0.97) 100%)"
              : dueDateInfo.expired
              ? "rgba(239,68,68,0.15)"
              : dueDateInfo.notYet
              ? "linear-gradient(135deg, rgba(14,116,144,0.42) 0%, rgba(15,67,92,0.72) 52%, rgba(15,23,42,0.90) 100%)"
              : "linear-gradient(135deg, rgba(51,65,85,0.88) 0%, rgba(30,41,59,0.92) 55%, rgba(15,23,42,0.95) 100%)"
        }}
        data-task-visual-state={showAsRejected ? "rejected" : showAsSubmitted || showAsPending ? "submitted" : showAsApproved || allSharedMembersCompleted ? "approved" : "open"}
        data-testid={`task-card-${task.id}`}
        onClick={(task as any).isShoppingList
          ? () => setShoppingListExpanded(v => !v)
          : isActionable ? handleComplete : undefined}
      >
        {showDueTodayHighlight && (
          <div className="lc-due-today-badge" data-testid={`badge-due-today-${task.id}`}>
            <CalendarDays className="h-4 w-4" />
            {t("tasks.todayBadge")}
          </div>
        )}
        <div className="text-center space-y-3">
          <DailyTaskContributors task={task} />
          {dailyTarget > 1 &&
            !task.assignedMemberCompletions?.length &&
            !task.sharedMemberCompletions?.length && (
            <>
              <DailyProgressBadge
                displayName={task.dailyContributors !== undefined ? undefined : member.displayName}
                completed={dailyProgress}
                total={dailyTarget}
                testId={`daily-progress-${task.id}`}
              />
            </>
          )}
          <div className={`flex justify-center p-4 rounded-2xl mx-auto w-fit shadow-inner ${
            showAsApproved ? "bg-green-500/25" : 
            showAsSubmitted ? "bg-amber-500/50" :
            showAsPending ? "bg-amber-500/50" :
            showAsRejected ? "lc-rejected-icon-well" :
            hasNoSlots ? "bg-amber-500/15" :
            allSharedMembersCompleted ? "bg-green-500/25" :
            isActionable ? "bg-gradient-to-br from-primary/25 to-primary/15 shadow-primary/15" :
            "bg-white/10"
          }`}>
            {isCompleting ? (
              <Loader2 className="h-12 w-12 text-primary animate-spin" />
            ) : showAsApproved ? (
              <CheckCircle2 className="h-12 w-12 text-green-500" />
            ) : showAsSubmitted ? (
              <CheckCircle2 className="h-12 w-12 text-amber-500" />
            ) : showAsPending ? (
              <CheckCircle2 className="h-12 w-12 text-amber-500" />
            ) : allSharedMembersCompleted ? (
              <CheckCircle2 className="h-12 w-12 text-green-500" />
            ) : (
              <TaskIcon
                className={`h-12 w-12 text-primary transition-all duration-300 ${isActionable || dueDateInfo.notYet ? "" : "opacity-40"}`}
              />
            )}
          </div>
          <div className="flex items-center justify-center gap-2">
            <h3 className="font-bold text-lg" style={{ fontFamily: "Fredoka, sans-serif" }}>
              {task.title}
            </h3>
            {task.requiresProof && isActionable && (
              <Camera className="h-4 w-4 text-sky-400 flex-shrink-0" />
            )}
            {/* Info Button - always visible */}
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                setShowDetails(true);
              }}
              className="h-7 w-7 rounded-full shrink-0"
              data-testid={`button-info-task-${task.id}`}
            >
              <Info className="h-4 w-4 text-primary" />
            </Button>
            {/* Multi-Completion Counter Badge */}
            {task.maxCompletions !== null && task.maxCompletions !== undefined && (
              <Badge 
                variant="secondary" 
                className="shrink-0 text-xs font-bold"
                data-testid={`badge-multi-completion-${task.id}`}
              >
                {task.completionCount || 0}/{task.maxCompletions}
              </Badge>
            )}
          </div>
          {isScheduledAppointment && (
            <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-cyan-200" data-testid={`text-appointment-assignees-${task.id}`}>
              <Users className="h-4 w-4" />
              {assignedMemberNames || member.displayName}
            </p>
          )}
          {task.recurrence === "immediate" && (
            <Badge className="lc-immediate-task-label mx-auto gap-1.5 px-3 py-1 text-sm font-bold border" data-testid={`badge-immediate-${task.id}`}>
              <RefreshCw className="h-4 w-4" />
              {t("tasks.immediate")}
            </Badge>
          )}
          
          {/* Multi-Assignment Task Info - Show teammates who need to complete (new style) */}
          {task.assignedMemberCompletions && task.assignedMemberCompletions.length > 0 && (
            <div className="space-y-2 text-left">
              {/* Teammates section */}
              <div className="p-2 bg-primary/5 rounded-xl">
                <div className="flex items-center justify-between gap-2">
                {task.isSharedTask ? (
                  <Badge className="lc-team-task-label mb-2 gap-1.5 px-3 py-1 text-sm font-bold border">
                    <Users className="h-4 w-4" />
                    {t("tasks.sharedTaskLabel")}
                  </Badge>
                ) : (
                  <p className="text-xs font-semibold text-muted-foreground mb-1.5">
                    <Users className="h-3 w-3 inline mr-1" />
                    {t("tasks.assignmentModeIndividual")}
                  </p>
                )}
                <TaskParticipantToggle total={task.assignedMemberCompletions.length} expanded={participantsExpanded} onToggle={toggleParticipants} controls={`kid-assigned-list-${task.id}`} />
                </div>
                <div id={`kid-assigned-list-${task.id}`} className="flex flex-col items-start gap-1">
                  {visibleAssignedMembers.map((m) => {
                    const hasSubmitted = m.hasSubmitted ?? (m.status !== null);
                    if (dailyTarget > 1) {
                      return (
                        <div key={m.memberId}>
                          <DailyProgressBadge
                            displayName={m.displayName}
                            completed={m.dailyProgress || 0}
                            total={dailyTarget}
                            testId={`daily-progress-${task.id}-${m.memberId}`}
                          />
                        </div>
                      );
                    }
                    return (
                      <Badge 
                        key={m.memberId} 
                        variant={hasSubmitted ? "default" : "outline"}
                        className="lc-multi-task-member-badge gap-1 text-xs"
                      >
                        <Avatar className="h-4 w-4">
                          <AvatarImage src={getAvatarUrl(m.activeSkinId, m.avatarUrl, m.useCustomAvatar)} />
                          <AvatarFallback 
                            className="text-xs text-white font-bold"
                            style={{ backgroundColor: m.color }}
                          >
                            {m.displayName[0]}
                          </AvatarFallback>
                        </Avatar>
                        {m.displayName} · {m.status === "approved"
                          ? t("tasks.memberStatusApproved")
                          : m.status === "pending"
                            ? submittedMemberStatus
                            : m.status === "rejected"
                              ? t("tasks.memberStatusRejected")
                              : t("tasks.memberStatusOpen")}
                      </Badge>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("tasks.sharedProgress", {
                    completed: task.assignedMemberCompletions.filter(m => m.hasCompleted).length,
                    total: task.assignedMemberCompletions.length
                  })}
                </p>
              </div>
              
              {/* Task description */}
              {task.description && (
                <p className="text-xs text-muted-foreground px-2 line-clamp-2">
                  {task.description}
                </p>
              )}
            </div>
          )}

          {/* Legacy Shared Task Info - Show teammates and description (using sharedMemberIds) */}
          {task.isSharedTask && task.sharedMemberCompletions && task.sharedMemberCompletions.length > 0 && !task.assignedMemberCompletions && (
            <div className="space-y-2 text-left">
              {/* Teammates section */}
              <div className="p-2 bg-primary/5 rounded-xl">
                <div className="flex items-center justify-between gap-2">
                <Badge className="lc-team-task-label mb-2 gap-1.5 px-3 py-1 text-sm font-bold border">
                  <Users className="h-4 w-4" />
                  {t("tasks.sharedTaskLabel")}
                </Badge>
                <TaskParticipantToggle total={task.sharedMemberCompletions.length} expanded={participantsExpanded} onToggle={toggleParticipants} controls={`kid-shared-list-${task.id}`} />
                </div>
                <div id={`kid-shared-list-${task.id}`} className="flex flex-col items-start gap-1">
                  {visibleSharedMembers.map((m) => dailyTarget > 1 ? (
                    <div key={m.memberId}>
                      <DailyProgressBadge
                        displayName={m.displayName}
                        completed={m.dailyProgress || 0}
                        total={dailyTarget}
                        testId={`daily-progress-${task.id}-${m.memberId}`}
                      />
                    </div>
                  ) : (
                    <Badge 
                      key={m.memberId} 
                      variant={m.status === "rejected" ? "destructive" : m.hasCompleted ? "default" : "outline"}
                      className="lc-multi-task-member-badge gap-1 text-xs"
                    >
                      <Avatar className="h-4 w-4">
                        <AvatarImage src={getAvatarUrl(m.activeSkinId, m.avatarUrl, m.useCustomAvatar)} />
                        <AvatarFallback 
                          className="text-xs text-white font-bold"
                          style={{ backgroundColor: m.color }}
                        >
                          {m.displayName[0]}
                        </AvatarFallback>
                      </Avatar>
                      {m.displayName} · {m.status === "approved" || m.hasCompleted
                        ? t("tasks.memberStatusApproved")
                        : m.status === "pending"
                            ? submittedMemberStatus
                          : m.status === "rejected"
                            ? t("tasks.memberStatusRejected")
                            : t("tasks.memberStatusOpen")}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("tasks.sharedProgress", {
                    completed: task.sharedMemberCompletions.filter(m => m.hasCompleted).length,
                    total: task.sharedMemberCompletions.length
                  })}
                </p>
              </div>
              
              {/* Task description for shared tasks */}
              {task.description && (
                <p className="text-xs text-muted-foreground px-2 line-clamp-2">
                  {task.description}
                </p>
              )}
            </div>
          )}

          {/* Shopping List Items */}
          {(task as any).isShoppingList && (
            <KidShoppingListSection taskId={task.id} expanded={shoppingListExpanded} onToggle={() => setShoppingListExpanded(v => !v)} />
          )}

          {/* A manually selected calendar date is an appointment, not a deadline. */}
          {scheduledAppointmentText && (
            <Badge
              variant="outline"
              className="lc-next-date-label gap-2 px-3 py-1.5 text-sm font-bold rounded-xl"
              data-testid={`badge-due-date-${task.id}`}
            >
              <Calendar className="h-4 w-4" />
              {scheduledAppointmentText}
            </Badge>
          )}

          {isWeekendUnavailable && (
            <Badge
              variant="outline"
              className="lc-next-date-label gap-2 px-3 py-1.5 text-sm font-bold rounded-xl"
              data-testid={`badge-weekend-${task.id}`}
            >
              <Moon className="h-4 w-4" />
              {t("tasks.weekendUnavailable")}
            </Badge>
          )}

          {isWeekendUnavailable ? (
            <div className="flex items-center justify-center gap-1.5">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span className="text-sm font-bold text-muted-foreground">{task.points}</span>
            </div>
          ) : showAsRejected ? (
            <div className="space-y-2 w-full flex flex-col items-center">
              <div className="lc-rejected-label" data-testid={`status-rejected-${task.id}`}>
                <AlertTriangle className="h-4 w-4" />
                {t("tasks.memberStatusRejected")}
              </div>
              {isActionable ? (
                <div className="lc-rejected-retry" data-testid={`button-retry-task-${task.id}`}>
                  <RefreshCw className="h-4 w-4" />
                  {statusMessage}
                </div>
              ) : null}
              <div className="flex items-center justify-center gap-1.5">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="text-sm font-bold lc-rejected-points">{task.points}</span>
              </div>
            </div>
          ) : statusMessage ? (
            <div className="space-y-1.5 w-full">
              <div 
                className={`text-sm px-4 py-2 rounded-full text-center font-semibold border ${
                  showAsSubmitted ? 'bg-amber-500/40 border-amber-400/60 text-amber-600 dark:text-amber-400' :
                  showAsPending ? 'bg-amber-500/40 border-amber-400/60 text-amber-600 dark:text-amber-400' :
                  showAsApproved || allSharedMembersCompleted ? 'bg-green-500/15 border-green-400/30 text-green-600 dark:text-green-400' :
                  isRejected ? 'bg-blue-500/15 border-blue-400/30 text-blue-600 dark:text-blue-400' :
                  hasNoSlots ? 'bg-amber-500/15 border-amber-400/30 text-amber-600 dark:text-amber-400' :
                  dueDateInfo.expired ? 'bg-destructive/15 border-destructive/30 text-destructive' :
                  'bg-white/8 border-white/15 text-muted-foreground'
                }`}
              >
                {statusMessage}
              </div>
              <div className={`flex items-center justify-center gap-1.5 ${dueDateInfo.notYet ? "" : "opacity-55"}`}>
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="text-sm font-bold text-muted-foreground">{task.points}</span>
              </div>
            </div>
          ) : (
            <div
              className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-amber-500/90 to-yellow-400/90 text-white px-4 py-2 rounded-full font-bold text-base shadow-md shadow-amber-900/30"
              onClick={(task as any).isShoppingList ? (e) => { e.stopPropagation(); setShoppingListExpanded(v => !v); } : undefined}
            >
              <Star className="h-4 w-4 fill-white text-white" />
              <span>+{task.points}</span>
            </div>
          )}
          
          {hasNoSlots && task.remainingSlots === 0 && (
            <div className="flex items-center justify-center gap-1.5 text-xs bg-amber-500/10 text-amber-600 dark:text-amber-400 px-3 py-1 rounded-full border border-amber-400/20 font-medium">
              {t("kidDashboard.noSlotsLeft")}
            </div>
          )}

          {/* Available-again time chip for locked recurring tasks */}
          <KidAvailabilityBadge taskId={task.id} text={availabilityText} />
        </div>
      </Card>

      {/* Task Details Dialog */}
      <AlertDialog open={showDetails} onOpenChange={setShowDetails}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-3 text-2xl" style={{ fontFamily: "Fredoka, sans-serif" }}>
              <div className="p-3 bg-primary/10 rounded-2xl">
                <TaskIcon className="h-10 w-10 text-primary" />
              </div>
              {task.title}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4 pt-4">
                {task.description && (
                  <div className="text-base text-foreground">
                    <span className="font-semibold block mb-1">{t("kidDashboard.description")}</span>
                    <span className="whitespace-pre-wrap block">{task.description}</span>
                  </div>
                )}
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center p-3 bg-muted/50 rounded-xl">
                    <span className="font-semibold">{t("kidDashboard.pointsToEarn")}</span>
                    <Badge variant="secondary" className="text-lg font-bold px-3 py-1">
                      +{task.points}
                    </Badge>
                  </div>
                  
                  {task.requiresApproval && (
                    <div className="flex justify-between items-center p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800">
                      <span className="font-semibold">{t("kidDashboard.needsApproval")}</span>
                      <CheckCircle2 className="h-5 w-5 text-amber-500" />
                    </div>
                  )}
                  
                  {task.requiresProof && (
                    <div className="flex justify-between items-center p-3 bg-blue-50 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-800">
                      <span className="font-semibold">{t("kidDashboard.needsPhoto")}</span>
                      <Lightbulb className="h-5 w-5 text-blue-500" />
                    </div>
                  )}

                  {availabilityText && (
                    <div className="flex justify-between items-center p-3 bg-muted/50 rounded-xl">
                      <span className="font-semibold">{t("tasks.availableAgainLabel")}</span>
                      <div className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>{formatKidAvailabilityDate(availabilityDate!, i18n.language)}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction data-testid="button-close-task-details">{t("kidDashboard.close")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}


// Scrollt die Pinnwand so, dass sie direkt unterhalb des fixen Headers erscheint
function scrollToPinboard(el: HTMLElement) {
  const root = document.getElementById("root") ?? document.documentElement;
  const header = document.querySelector("[data-app-header]") as HTMLElement | null;
  // headerBottom ist die Unterkante des Headers (viewport-relativ, inkl. safe-area)
  const headerBottom = header ? header.getBoundingClientRect().bottom : 72;
  // Wo ist das Element gerade (viewport-relativ)?
  const currentTop = el.getBoundingClientRect().top;
  // Wir wollen, dass currentTop nach dem Scroll gleich headerBottom + 8px ist
  const delta = currentTop - (headerBottom + 8);
  root.scrollTo({ top: root.scrollTop + delta, behavior: "smooth" });
}

function scrollToSection(id: string, behavior: ScrollBehavior = "smooth") {
  const root = document.getElementById("root") ?? document.documentElement;
  const el = document.getElementById(id);
  if (!el) return;
  const header = document.querySelector("[data-app-header]") as HTMLElement | null;
  const headerBottom = header ? header.getBoundingClientRect().bottom : 72;
  const currentTop = el.getBoundingClientRect().top;
  const delta = currentTop - (headerBottom + 16);
  root.scrollTo({ top: root.scrollTop + delta, behavior });
}

export default function KidDashboard({ fokusViewOverride }: { fokusViewOverride?: FokusMemberView } = {}) {
  const { t } = useTranslation();
  const fokusState = useFokus();
  // Collection entry points stay hidden until Fokus state is resolved (no flash).
  const fokusActive = fokusState.active || !fokusState.ready;
  useFokusDeepLink(fokusState.active);
  // Fokus member board view (URL-derived: /kid-dashboard?view=tasks|rewards|community).
  const kidSearch = useSearch();
  const fokusView = fokusViewOverride ?? parseFokusMemberView(kidSearch);
  const [fokusDayFilter, setFokusDayFilter] = useState<FokusDayFilter>("all");
  const [fokusListFilter, setFokusListFilter] = useState<FokusListFilter>("all");
  const { toast } = useToast();
  
  // Helper: Format period for display with translations
  const formatPeriod = (period: string, type: "weekly" | "monthly"): string => {
    if (type === "weekly") {
      const match = period.match(/(\d{4})-W(\d{2})/);
      if (match) {
        return t("kidDashboard.weekFormat", { week: match[2], year: match[1] });
      }
    } else {
      const match = period.match(/(\d{4})-(\d{2})/);
      if (match) {
        const monthKeys = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
        const monthKey = monthKeys[parseInt(match[2]) - 1];
        const monthName = t(`kidDashboard.monthNames.${monthKey}`);
        return `${monthName} ${match[1]}`;
      }
    }
    return period;
  };
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [editMemberDialogOpen, setEditMemberDialogOpen] = useState(false);
  const [switchMemberDialogOpen, setSwitchMemberDialogOpen] = useState(false);
  const [memberToEdit, setMemberToEdit] = useState<FamilyMember | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [requestRewardDialogOpen, setRequestRewardDialogOpen] = useState(false);
  const savedScrollRef = useRef(0);
  const [chatBarCollapsed, setChatBarCollapsed] = useState(() => {
    try { return localStorage.getItem("herokids_chatbar_collapsed") === "true"; } catch { return false; }
  });

  // Parental Gate state
  const [parentalGateOpen, setParentalGateOpen] = useState(false);
  const [parentalGateQ, setParentalGateQ] = useState({ question: "", answer: 0 });
  const [parentalGateInput, setParentalGateInput] = useState("");
  const [parentalGateError, setParentalGateError] = useState(false);
  const [justJoinedIds, setJustJoinedIds] = useState<Set<string>>(new Set());
  const [dismissedSharedIds, setDismissedSharedIds] = useState<Set<string>>(new Set());

  function generateMathQ() {
    const ops = [
      () => { const a = Math.floor(Math.random() * 9) + 2; const b = Math.floor(Math.random() * 9) + 2; return { question: `${a} × ${b}`, answer: a * b }; },
      () => { const a = Math.floor(Math.random() * 50) + 20; const b = Math.floor(Math.random() * 30) + 10; return { question: `${a} + ${b}`, answer: a + b }; },
    ];
    return ops[Math.floor(Math.random() * ops.length)]();
  }

  function openParentalGate() {
    setParentalGateQ(generateMathQ());
    setParentalGateInput("");
    setParentalGateError(false);
    setParentalGateOpen(true);
  }

  function handleParentalGateSubmit() {
    if (parseInt(parentalGateInput) === parentalGateQ.answer) {
      setParentalGateOpen(false);
      navigate("/pricing");
    } else {
      setParentalGateError(true);
      setParentalGateQ(generateMathQ());
      setParentalGateInput("");
    }
  }

  // Kick WKWebView header repaint on mount (App.tsx already owns --sat, no re-read here)
  useEffect(() => {
    const t = setTimeout(() => kickHeaderRepaint(), 300);
    return () => clearTimeout(t);
  }, []);

  // Scroll to pinboard when navigated here from a pinboard_posted notification
  useEffect(() => {
    if (window.location.hash !== "#pinboard") return;
    const el = document.getElementById("pinboard");
    if (el) {
      setTimeout(() => scrollToPinboard(el), 300);
    }
  }, []);

  useEffect(() => {
    const target = sessionStorage.getItem("dashboardScrollTarget");
    if (!target) return;
    sessionStorage.removeItem("dashboardScrollTarget");

    // Retry until the section element appears in the DOM (data may still be loading)
    let attempts = 0;
    const maxAttempts = 10;
    let timerId: ReturnType<typeof setTimeout>;

    let settleTimer: ReturnType<typeof setTimeout>;

    const tryScroll = () => {
      const el = document.getElementById(target);
      if (el) {
        // Wait for layout to fully settle after data loads, then scroll once (instant = no jump)
        settleTimer = setTimeout(() => scrollToSection(target, "instant"), 300);
        return;
      }
      attempts++;
      if (attempts < maxAttempts) {
        timerId = setTimeout(tryScroll, 200);
      }
    };

    // First attempt after 400ms (App.tsx scroll-to-top runs before this)
    timerId = setTimeout(tryScroll, 400);
    return () => { clearTimeout(timerId); clearTimeout(settleTimer); };
  }, []);

  // Lock #root scroll while any dialog is open — same pattern as parent dashboard
  const anyKidDialogOpen = taskDialogOpen || requestRewardDialogOpen || editMemberDialogOpen || switchMemberDialogOpen;
  const prevAnyKidDialogOpenRef = useRef(false);
  useLayoutEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;
    if (anyKidDialogOpen) {
      savedScrollRef.current = root.scrollTop;
      root.style.overflowY = 'hidden';
      prevAnyKidDialogOpenRef.current = true;
    } else if (prevAnyKidDialogOpenRef.current) {
      // Only restore scroll when a dialog was actually just closed
      prevAnyKidDialogOpenRef.current = false;
      root.style.overflowY = 'auto';
      const target = savedScrollRef.current;
      root.scrollTop = target;
      const t1 = setTimeout(() => { root.scrollTop = target; }, 350);
      const t2 = setTimeout(() => { root.scrollTop = target; }, 700);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    } else {
      // Initial mount: just ensure overflow is auto, don't touch scrollTop
      root.style.overflowY = 'auto';
    }
    return undefined;
  }, [anyKidDialogOpen]);

  const [leaderboardPeriod, setLeaderboardPeriod] = useState<"week" | "month">("week");

  // Detect desktop for sticky leaderboard sidebar (lg = 1024px)
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 1024);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    localStorage.setItem("herokids_chatbar_collapsed", String(chatBarCollapsed));
  }, [chatBarCollapsed]);

  const [kidTaskFilter, setKidTaskFilter] = useState<"daily" | "weekly" | "monthly" | "onetime" | "all">("all");
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem("herokids_kid_collapsed_categories");
      return saved ? new Set<string>(JSON.parse(saved)) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  });

  // Auto-refresh tasks at midnight when daily tasks reset
  useMidnightRefresh();

  // Family Goals mutations
  const contributeMutation = useMutation({
    mutationFn: async (goalId: string) => {
      return await apiRequest("POST", `/api/family-goals/${goalId}/contribute`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/family-goals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      celebrate({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    },
    onError: (error: any) => {
      toast({
        title: t("kidDashboard.error"),
        description: error.message || t("kidDashboard.contributionError"),
        variant: "destructive",
      });
    },
  });

  // Create reward request (children can propose new rewards)
  const createRewardRequestMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/reward-requests", data);
    },
    onSuccess: () => {
      trackEvent("reward_requested", { actor_role: "child" });
      queryClient.invalidateQueries({ queryKey: ["/api/reward-requests"] });
      setRequestRewardDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: t("kidDashboard.error"),
        description: error.message || t("kidDashboard.wishError"),
        variant: "destructive",
      });
    },
  });

  // Reward Sharing Mutations
  const startSharingMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("POST", `/api/rewards/redemptions/${redemptionId}/share`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rewards/shared"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
    },
    onError: (error: any) => {
      toast({
        title: t("kidDashboard.error"),
        description: error.message || t("kidDashboard.sharingStartError"),
        variant: "destructive",
      });
    },
  });

  const joinSharingMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("POST", `/api/rewards/redemptions/${redemptionId}/join`, {});
    },
    onSuccess: (_data, redemptionId) => {
      const idStr = String(redemptionId);
      setDismissedSharedIds(prev => new Set([...prev, idStr]));
      queryClient.invalidateQueries({ queryKey: ["/api/rewards/shared"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/device-link/session"] });
    },
    onError: (error: any, redemptionId) => {
      const idStr = String(redemptionId);
      setJustJoinedIds(prev => { const next = new Set(prev); next.delete(idStr); return next; });
      toast({
        title: t("kidDashboard.error"),
        description: error.message || t("kidDashboard.joinError"),
        variant: "destructive",
      });
    },
  });

  const leaveSharingMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("POST", `/api/rewards/redemptions/${redemptionId}/leave-sharing`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rewards/shared"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/device-link/session"] });
    },
    onError: (error: any) => {
      toast({
        title: t("kidDashboard.error"),
        description: error.message || t("kidDashboard.leaveError"),
        variant: "destructive",
      });
    },
  });

  const finalizeSharingMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("POST", `/api/rewards/redemptions/${redemptionId}/finalize`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rewards/shared"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      celebrate({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    },
    onError: (error: any) => {
      toast({
        title: t("kidDashboard.error"),
        description: error.message || t("kidDashboard.sharingCompleteError"),
        variant: "destructive",
      });
    },
  });

  const cancelRedemptionMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("DELETE", `/api/reward-redemptions/${redemptionId}`);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions/pending-count"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rewards/shared"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/device-link/session"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
    },
    onError: (error: any) => {
      toast({ title: t("rewardsBoard.cancelError"), description: error.message, variant: "destructive" });
    },
  });

  const cancelSharingMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("POST", `/api/rewards/redemptions/${redemptionId}/cancel-sharing`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rewards/shared"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
    onError: (error: any) => {
      toast({
        title: t("kidDashboard.error"),
        description: error.message || t("kidDashboard.sharingCancelError"),
        variant: "destructive",
      });
    },
  });

  // Load user and member data - support both Replit Auth and Device Sessions
  const { data: authUser, isLoading: userLoading } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  // Check for device session (for linked child devices)
  // This response now includes full member data including skin fields
  const { data: deviceSession, isLoading: deviceSessionLoading } = useQuery<{
    authenticated: boolean;
    memberId?: string;
    memberName?: string;
    familyName?: string;
    role?: string;
    avatarUrl?: string | null;
    color?: string;
    activeSkinId?: string | null;
    discoveredSkinIds?: string[];
    useCustomAvatar?: boolean;
    totalPoints?: number;
    totalEarned?: number;
    weeklyPoints?: number;
    monthlyPoints?: number;
    starsFound?: number;
  }>({
    queryKey: ["/api/device-link/session"],
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  // User is authenticated via either Replit Auth OR Device Session
  const isDeviceAuthenticated = deviceSession?.authenticated === true;
  const hasAnyAuth = !!authUser || isDeviceAuthenticated;

  // For both Replit Auth and Device Session users, fetch fresh member from API
  // This ensures we always have up-to-date points data
  const { data: memberFromApi, isLoading: memberApiLoading } = useQuery<FamilyMember>({
    queryKey: ["/api/family-members/current"],
    enabled: !!authUser || isDeviceAuthenticated, // Fetch for both auth types
    staleTime: 5 * 60 * 1000,
  });

  // Build member object from device session if available
  const memberFromDeviceSession: FamilyMember | undefined = isDeviceAuthenticated && deviceSession?.memberId ? {
    startSkinOptions: null,
    freeStarterSkinId: null,
    firstTaskCreatedAt: null,
    startCompletedAt: null,
    id: deviceSession.memberId,
    familyName: deviceSession.familyName || "",
    displayName: deviceSession.memberName || "",
    role: (deviceSession.role as "parent" | "child") || "child",
    avatarUrl: deviceSession.avatarUrl || null,
    color: deviceSession.color || "#3B82F6",
    activeSkinId: deviceSession.activeSkinId || null,
    totalPoints: deviceSession.totalPoints || 0,
    totalEarned: deviceSession.totalEarned || 0,
    weeklyPoints: deviceSession.weeklyPoints || 0,
    monthlyPoints: deviceSession.monthlyPoints || 0,
    userId: null,
    pinCode: null,
    rewardsRedeemed: 0,
    unlockedSkins: [],
    discoveredSkinIds: deviceSession.discoveredSkinIds || [],
    useCustomAvatar: deviceSession.useCustomAvatar || false,
    useThemeBackground: true,
    avatarHistory: [],
    lastReadChatAt: null,
    excludeFromLeaderboard: false,
    starsFound: deviceSession.starsFound || 0,
    earnedLegacySkinIds: [],
    isPaused: false,
    createdAt: null,
    updatedAt: null,
  } : undefined;

  // Use API member (fresh data) with fallback to device session data
  const member = memberFromApi || memberFromDeviceSession;
  // Fokus sub-page profile menu deep link: /kid-dashboard?edit=profile opens the existing editor once.
  const editProfileRequested = new URLSearchParams(kidSearch).get("edit") === "profile";
  const [, navigateKid] = useLocation();
  useEffect(() => {
    if (!editProfileRequested || !member) return;
    setMemberToEdit(member);
    setEditMemberDialogOpen(true);
    navigateKid("/kid-dashboard", { replace: true });
  }, [editProfileRequested, member?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [kidDashboardView, setKidDashboardView] = useMemberDashboardView(member?.id);
  const kidStart = useStartSkin(member);
  const [kidStarterSelection, setKidStarterSelection] = useState<ChildStarterSelection | null>(null);
  // Child-only starter: shown while pending, held through the image-ready transition.
  const kidStarterHeldFor = useRef<string | null>(null);
  // Fokus (or unresolved Fokus state) never shows the game starter. Stored
  // startSkinOptions stay untouched; Fokus off restores the pending entry.
  const kidStarterSuppressed = fokusActive;
  const kidStarterGate = (held: boolean) => kidStarterVisible({
    fokusGate: kidStarterSuppressed, isChild: member?.role === "child", hasOptions: !!member?.startSkinOptions,
    pending: kidStart.pending, selecting: kidStart.selecting, heldForThisMember: held,
    tourReady: kidStart.tourReady, error: !!kidStart.error,
  });
  const kidStarterActive = kidStarterGate(false).active;
  if (kidStarterActive) kidStarterHeldFor.current = member!.id;
  else if (kidStarterHeldFor.current && (kidStarterHeldFor.current !== member?.id || kidStart.tourReady)) kidStarterHeldFor.current = null;
  // Held through the image-ready crossfade only for the member who saw the offer.
  const showKidStarter = kidStarterGate(!!member && kidStarterHeldFor.current === member.id).show;
  const scrollableStarter = useScrollableStarterLayout();
  useParentStartOcclusion(showKidStarter && !scrollableStarter, "child");
  const memberLoading = memberApiLoading || deviceSessionLoading;

  // WebSocket connection for real-time updates
  const [completedGoal, setCompletedGoal] = useState<{ id: string | number; title: string } | null>(null);
  useWebSocket(member?.familyName || null, undefined, {
    onGoalCompleted: (goalId, goalTitle) => {
      if (!member) return;
      const key = `herokids_goal_celebrated_${goalId}`;
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, '1');
        setCompletedGoal({ id: goalId, title: goalTitle });
      }
    },
  });

  const { data: realMember } = useQuery<FamilyMember>({
    queryKey: ["/api/family-members/real"],
    enabled: hasAnyAuth,
    staleTime: 5 * 60 * 1000,
  });

  const { data: familyData } = useQuery<Family>({
    queryKey: ["/api/families/current"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  const { visible: showMinigames } = useMinigamesVisibility({
    fokusActive,
    familyMinigamesEnabled: familyData?.minigamesEnabled,
  });

  // Phone & unfolded Duo Kid Hub V2 (desktop web, iPad & Fokus stay 100% classic)
  // V2 also stays active on phones rotated to landscape (short side <= 500px, width <= 1024px)
  const PHONE_ANY_ORIENTATION_MQ = "(max-width: 767px), (max-height: 500px) and (max-width: 1024px) and (orientation: landscape)";
  const isDuoUnfolded = useDuoUnfolded();
  const [isPhoneV2Viewport, setIsPhoneV2Viewport] = useState<boolean>(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia(PHONE_ANY_ORIENTATION_MQ).matches;
  });
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mqV2 = window.matchMedia(PHONE_ANY_ORIENTATION_MQ);
    const onV2Change = (e: MediaQueryListEvent) => setIsPhoneV2Viewport(e.matches);
    setIsPhoneV2Viewport(mqV2.matches);
    mqV2.addEventListener?.("change", onV2Change);
    return () => {
      mqV2.removeEventListener?.("change", onV2Change);
    };
  }, []);
  const [hubView, setHubView] = useState<KidHubView>(() =>
    typeof window !== "undefined" ? parseKidHubView(window.location.search) : "home",
  );
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPopState = () => setHubView(parseKidHubView(window.location.search));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const [treasureSeenTick, setTreasureSeenTick] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onSeen = () => setTreasureSeenTick(n => n + 1);
    window.addEventListener(TREASURE_SEEN_EVENT, onSeen);
    return () => window.removeEventListener(TREASURE_SEEN_EVENT, onSeen);
  }, []);
  const selectHubView = (nextView: KidHubView) => {
    setHubView(nextView);
    try {
      const url = new URL(window.location.href);
      if (nextView === "home") {
        url.searchParams.delete("view");
      } else {
        url.searchParams.set("view", nextView);
      }
      window.history.pushState({}, "", url.toString());
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    } catch {
      // Ignore history errors in restricted webviews
    }
  };

  const { data: familyMembers = [] } = useQuery<FamilyMember[]>({
    queryKey: ["/api/family-members"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  const { data: rewards = [] } = useQuery<Reward[]>({
    queryKey: ["/api/rewards"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  const { data: tasks = [] } = useQuery<TaskWithMeta[]>({
    queryKey: ["/api/tasks"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 30 * 1000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
  const { data: appointmentTasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/appointments"],
    enabled: !!member,
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
    refetchOnWindowFocus: true,
  });

  // Fetch family goals
  const { data: goals = [] } = useQuery<FamilyGoal[]>({
    queryKey: ["/api/family-goals"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  const goalPreview = familyGoalPreview(goals, kidDashboardView);
  const kidPolls = useFamilyPolls(member);

  // Show celebration modal for recently completed goals that haven't been celebrated yet.
  // This catches members who missed the live WS event (e.g. were on a sub-page).
  useEffect(() => {
    if (!goals.length || !member) return;
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    for (const goal of goals) {
      if (!goal.isActive && goal.completedAt) {
        const completedTime = new Date(goal.completedAt).getTime();
        if (completedTime > sevenDaysAgo) {
          const key = `herokids_goal_celebrated_${goal.id}`;
          if (!localStorage.getItem(key)) {
            localStorage.setItem(key, '1');
            setCompletedGoal({ id: goal.id, title: goal.title });
            break;
          }
        }
      }
    }
    return undefined;
  }, [goals, member]);

  // Fetch reward redemptions (child's redeemed rewards)
  const { data: redemptions = [] } = useQuery<(RewardRedemption & { rewardTitle?: string })[]>({
    queryKey: ["/api/reward-redemptions"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch active shared rewards from other family members
  const { data: sharedRewards = [] } = useQuery<SharedReward[]>({
    queryKey: ["/api/rewards/shared"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  const joinableRewards = getJoinableRewards(sharedRewards, member?.id, dismissedSharedIds);

  // Fetch unread chat message count
  const { data: unreadChatData } = useQuery<{ count: number }>({
    queryKey: ["/api/chat/unread-count"],
    enabled: !!member && (hasFeature(familyData?.subscriptionTier as SubscriptionTier || "free", "familyChat") || !!(familyData?.trialEndsAt && new Date(familyData.trialEndsAt) > new Date())),
    staleTime: 5 * 60 * 1000,
  });

  // Fetch achievement definitions for special rewards display
  const { data: achievements = [] } = useQuery<AchievementDefinition[]>({
    queryKey: ["/api/achievements"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  // Filter for all active achievements
  const specialRewards = achievements
    .filter(a => a.isActive)
    .sort((a, b) => {
      // Sort by type priority, then by slug for stable ordering
      const order: Record<string, number> = {
        "perfect_week": 0,
        "weekly_leaderboard": 1,
        "first_weekly_finisher": 2,
        "lifetime_milestone": 3,
        "task_streak": 4,
      };
      const typeDiff = (order[a.type] ?? 99) - (order[b.type] ?? 99);
      if (typeDiff !== 0) return typeDiff;
      return a.slug.localeCompare(b.slug);
    });

  // Filter to show only this child's redemptions, sorted by newest first
  const myRedemptions = member 
    ? redemptions
        .filter(r => r.memberId === member.id)
        .sort((a, b) => {
          const dateA = a.redeemedAt ? new Date(a.redeemedAt).getTime() : 0;
          const dateB = b.redeemedAt ? new Date(b.redeemedAt).getTime() : 0;
          return dateB - dateA;
        })
    : [];

  // Shared rewards this member has joined as participant (not initiator)
  // Use `redemptions` (all family redemptions) so that sharing_finalized is also included
  const joinedSharedRewards = member
    ? (redemptions as any[]).filter(r =>
        r.memberId !== member.id &&
        Array.isArray(r.sharingParticipants) &&
        r.sharingParticipants.some((p: any) => p.memberId === member.id)
      )
    : [];

  // Combined chronological list for dashboard "last 2 active" section (fulfilled rewards live in /my-rewards)
  const dashboardLastTwo = [
    ...myRedemptions.map(r => ({ ...r, _isOwn: true })),
    ...joinedSharedRewards.map(r => ({ ...r, _isOwn: false })),
  ]
    .filter((r) => r.status !== "completed")
    .sort((a, b) => {
      const da = a.redeemedAt ? new Date(a.redeemedAt).getTime() : 0;
      const db = b.redeemedAt ? new Date(b.redeemedAt).getTime() : 0;
      return db - da;
    })
    .slice(0, 2);

  // Edit member mutation
  const editMemberMutation = useMutation({
    mutationFn: async ({ memberId, data }: { memberId: string; data: any }) => {
      return await apiRequest("PUT", `/api/family-members/${memberId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      setEditMemberDialogOpen(false);
      setMemberToEdit(null);
      if (isPhotoUsed()) {
        clearPhotoUsed();
        setTimeout(() => { window.location.href = window.location.pathname; }, 500);
      }
    },
    onError: (error: any) => {
      toast({
        title: t("toast.failedUpdateProfile"),
        description: error.message || t("toast.unableUpdateProfile"),
        variant: "destructive",
      });
    },
  });

  // Switch member mutation (for parents to switch between profiles)
  const switchMemberMutation = useMutation({
    mutationFn: async (params: { memberId: string | null; pinCode?: string }) => {
      const response = await apiRequest("POST", "/api/family-members/switch", params);
      return await response.json();
    },
    onSuccess: (data: any) => {
      // Update the active profile immediately while the switch dialog still
      // covers the dashboard. This prevents the previous profile from flashing
      // between the dialog closing and the member query finishing its refetch.
      if (data?.member) {
        queryClient.setQueryData(["/api/family-members/current"], data.member);
      }

      // Invalidate member-related queries but keep auth data intact
      // This prevents the FamilySetup flash during navigation
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/skins"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stars"] });
      
      // Navigate immediately via client-side routing. A full page reload
      // (window.location.href)
      // would trigger a native WebView navigation on iOS, which briefly shows
      // the "Be right back!" outage fallback screen even on a normal switch.
      if (data?.member?.role === "child") {
        navigate("/kid-dashboard");
      } else if (data?.member?.role === "parent") {
        navigate("/dashboard");
      }

      // Keep the dialog visible until React has painted the destination
      // dashboard with the newly cached member, then remove the cover.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setSwitchMemberDialogOpen(false));
      });
    },
    onError: (error: any) => {
      toast({
        title: t("toast.failedSwitchMember"),
        description: error?.status === 401 && error?.data?.message === "Unauthorized"
          ? t("auth.sessionExpired", "Deine Anmeldung ist abgelaufen. Bitte melde dich erneut an.")
          : error.message || t("toast.unableSwitchMember"),
        variant: "destructive",
      });
    },
  });

  // Complete task mutation (for task dialog)
  const completeTaskMutation = useMutation({
    mutationFn: async ({ taskId, proofPhotoUrl }: { taskId: string; proofPhotoUrl?: string }) => {
      const pushDeviceToken = getRememberedPushDeviceToken();
      const response = await fetch(`/api/tasks/${taskId}/complete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getDevHeaders(),
          ...(pushDeviceToken ? { "X-Push-Device-Token": pushDeviceToken } : {}),
        },
        body: JSON.stringify(proofPhotoUrl ? { proofPhotoUrl } : {}),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Unknown error" }));
        throw new Error(errorData.message || "Failed to complete task");
      }
      return response.json();
    },
    onMutate: async ({ taskId }) => {
      await queryClient.cancelQueries({ queryKey: ["/api/tasks"] });
      const previousTasks = queryClient.getQueryData(["/api/tasks"]);
      queryClient.setQueryData<any[]>(["/api/tasks"], (old) =>
        old ? old.map((t) => {
          if (t.id !== taskId) return t;
          // Team submissions stay pending until every teammate has submitted
          // (and until parental approval if required). Never imply an early payout.
          const awaitsApproval = t.requiresApproval || t.isSharedTask;
           const dailyTarget = t.dailyTarget || 1;
           const nextDailyProgress = Math.min((t.dailyProgress || 0) + 1, dailyTarget);
            const updateAssignedMemberProgress = (completions: any[] | undefined) =>
              completions?.map((completion) =>
                completion.memberId === member?.id
                  ? {
                      ...completion,
                      dailyProgress: Math.min((completion.dailyProgress || 0) + 1, dailyTarget),
                      ...(nextDailyProgress >= dailyTarget
                        ? {
                            hasCompleted: true,
                            status: awaitsApproval ? "pending" : "approved",
                          }
                        : {}),
                    }
                  : completion
              );
           if (dailyTarget > 1 && nextDailyProgress < dailyTarget) {
              return {
                ...t,
                dailyProgress: nextDailyProgress,
                assignedMemberCompletions: updateAssignedMemberProgress(t.assignedMemberCompletions),
                sharedMemberCompletions: updateAssignedMemberProgress(t.sharedMemberCompletions),
              };
          }
          const isLateAppointment = !!t.dueDate
            && t.recurrence === "none"
            && getDueDateWindow(
              String(t.dueDate).substring(0, 10),
              format(new Date(), "yyyy-MM-dd"),
            ).isGraceDay;
          if (awaitsApproval || isLateAppointment) {
             return {
               ...t,
               dailyProgress: dailyTarget > 1 ? nextDailyProgress : t.dailyProgress,
               memberHasCompleted: true,
               memberCompletionStatus: "pending",
                assignedMemberCompletions: updateAssignedMemberProgress(t.assignedMemberCompletions),
                sharedMemberCompletions: updateAssignedMemberProgress(t.sharedMemberCompletions),
             };
          }
           return {
             ...t,
             dailyProgress: dailyTarget > 1 ? nextDailyProgress : t.dailyProgress,
             memberHasCompleted: true,
             memberCompletionStatus: "approved",
              assignedMemberCompletions: updateAssignedMemberProgress(t.assignedMemberCompletions),
              sharedMemberCompletions: updateAssignedMemberProgress(t.sharedMemberCompletions),
           };
        }) : old
      );
      return { previousTasks };
    },
    onError: (error: any, _vars: any, context: any) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(["/api/tasks"], context.previousTasks);
      }
      toast({
        variant: "destructive",
        title: t("kidDashboard.error"),
        description: error.message || t("kidDashboard.taskError"),
      });
    },
    onSuccess: (result, variables) => {
      trackEvent("task_completed", {
        actor_role: "child",
        auto_approved: result.autoApproved === true,
        partial: result.partial === true,
        proof_attached: Boolean(variables.proofPhotoUrl),
      });
      if (result.partial) {
        queryClient.setQueryData<any[]>(["/api/tasks"], (old) =>
          old?.map((task) =>
            task.id === variables.taskId
              ? {
                  ...task,
                  dailyProgress: result.dailyProgress,
                  dailyTarget: result.dailyTarget,
                  memberHasCompleted: false,
                  memberCompletionStatus: null,
                }
              : task
          )
        );
        setTaskDialogOpen(false);
        setSelectedTask(null);
        clearPhotoUsed();
        return;
      }
      // The final teammate triggers the collective award; earlier team
      // submissions must not look like a point payout.
      if (shouldCelebrateTaskSubmission({
        isTeamTask: result.isTeamTask === true,
        autoApproved: result.autoApproved === true,
      })) {
        celebrate({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      setTaskDialogOpen(false);
      setSelectedTask(null);
      clearPhotoUsed();
    },
  });

  // Handler for completing a task from dialog
  const handleTaskComplete = (taskId: string, proofPhotoUrl?: string) => {
    completeTaskMutation.mutate({ taskId, proofPhotoUrl });
  };

  // Handler for opening task dialog
  const handleOpenTaskDialog = (task: TaskWithMeta) => {
    if (!member || !isTaskAssignedToMember(task, member.id)) {
      toast({
        variant: "destructive",
        title: t("kidDashboard.error"),
        description: t("tasks.notAssigned", { defaultValue: "Diese Aufgabe ist dir nicht zugewiesen." }),
      });
      return;
    }
    setSelectedTask(task);
    setTaskDialogOpen(true);
  };

  // Show loading state — use same fixed container so WKWebView never sees a layout shift
  const isLoading = userLoading || deviceSessionLoading || memberLoading;
  if (isLoading) {
    return <AppLoadingScreen />;
  }

  // If not logged in via either method
  if (!hasAnyAuth || !member) {
    return (
      <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1 }}>
        <Card className="p-8 text-center">
          <p className="text-lg mb-4">{t("kidDashboard.loginPrompt")}</p>
          <Button asChild>
            <Link href="/dashboard">{t("kidDashboard.goToDashboard")}</Link>
          </Button>
        </Card>
      </div>
    );
  }

  const currentPoints = member.totalPoints || 0;
  const streak = 0; // TODO: Implement streak tracking
  const isParent = member?.role === "parent";
  const isRealParent = realMember?.role === "parent";

  // Filter active rewards and sort newest first
  const activeRewards = rewards
    .filter(r => r.isActive)
    .sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });

  // Filter tasks: different logic for multi-completion vs multi-assignment vs normal tasks
  const myTasks = tasks.filter(t => {
    // The kid-style board can also be opened by a parent. Filter its audience
    // here rather than relying only on the child-specific API response.
    if (!isTaskAssignedToMember(t, member.id)) {
      return false;
    }

    // Multi-Completion Tasks (slot-based)
    if (t.maxCompletions !== null) {
      // Recurring Multi-Tasks: Always show (grayed out when all slots filled)
      if (t.recurrence !== "none" || !!t.recurrenceDays) {
        return true;
      }
      // One-time Multi-Tasks: Hide when ALL slots are filled (remainingSlots <= 0)
      return t.remainingSlots === null || t.remainingSlots === undefined || t.remainingSlots > 0;
    }
    
    // Multi-Assignment Tasks (new style - using taskAssignments, each member gets full points)
    if (t.assignedMemberCompletions && t.assignedMemberCompletions.length > 0 && !t.isSharedTask) {
      const allMembersCompleted = t.assignedMemberCompletions.every((m: { hasCompleted: boolean }) => m.hasCompleted);
      
      // Recurring: Always show (grayed out when all completed)
      if (t.recurrence !== "none" || !!t.recurrenceDays) {
        return true;
      }
      
      // One-time: Show until ALL assigned members completed
      if (!allMembersCompleted) {
        return true;
      }
      
      // All members completed - check if requires approval
      if (t.requiresApproval) {
        return t.memberCompletionStatus !== "approved";
      }
      
      return false;
    }
    
    // Legacy Shared Tasks (using sharedMemberIds): Special visibility logic
    if (t.isSharedTask && t.sharedMemberCompletions && t.sharedMemberCompletions.length > 0) {
      const allMembersCompleted = t.sharedMemberCompletions.every((m: { hasCompleted: boolean }) => m.hasCompleted);
      
      // Recurring Shared Tasks: Always show (grayed out when all completed)
      if (t.recurrence !== "none") {
        return true;
      }
      
      // One-time Shared Tasks: 
      // - Show until ALL members completed
      // - If requires approval: show until approved (memberCompletionStatus === "approved" only when allCompleted and no pending approval)
      if (!allMembersCompleted) {
        return true; // Still waiting for some members
      }
      
      // All members completed - check if requires approval
      if (t.requiresApproval) {
        // Hide only when explicitly approved by parent
        return t.memberCompletionStatus !== "approved";
      }
      
      // No approval needed and all completed - hide the task
      return false;
    }
    
    // One-time tasks with approval: stay visible (yellow pending state) until parent approves
    // One-time tasks without approval disappear immediately (task status becomes "completed" on backend)
    // Custom-interval tasks (recurrenceDays > 0) must be excluded — they stay visible after approval
    if (t.recurrence === "none" && t.memberCompletionStatus === "pending") {
      return true;
    }
    if (t.recurrence === "none" && !(t as any).recurrenceDays && t.requiresApproval && t.memberHasCompleted) {
      return t.memberCompletionStatus !== "approved";
    }

    // Normal one-time tasks: Hide when member (or family) has completed.
    // Custom-interval tasks (recurrence="none" but recurrenceDays > 0) are recurring —
    // keep them visible even after completion so the "available again in X days" UI shows.
    const isCustomInterval = !!(t as any).recurrenceDays;
    return !t.memberHasCompleted || t.recurrence !== "none" || isCustomInterval;
  });

  // Task categorization helpers for kid dashboard
  const getTaskCategory = (iconEmoji: string | null): string => {
    const emoji = iconEmoji || "⭐";
    const householdIcons = ["🧹", "🍽️", "🗑️", "🧺", "🛁", "🧼", "🪣", "🧽"];
    const schoolIcons = ["📚", "✏️", "📝", "📖", "🎒", "✍️", "📓", "🎓"];
    const selfCareIcons = ["🦷", "🚿", "💇", "🛏️", "👕", "👟", "🧴"];
    if (householdIcons.includes(emoji)) return "household";
    if (schoolIcons.includes(emoji)) return "school";
    if (selfCareIcons.includes(emoji)) return "selfCare";
    return "other";
  };

  const getCategoryLabel = (category: string): string => {
    const customNames = familyData?.categoryNames as { household?: string; school?: string; selfCare?: string; other?: string } | null | undefined;
    if (customNames && customNames[category as keyof typeof customNames]) {
      return customNames[category as keyof typeof customNames]!;
    }
    const labels: Record<string, string> = {
      household: t("dashboard.categoryHousehold"),
      school: t("dashboard.categorySchool"),
      selfCare: t("dashboard.categorySelfCare"),
      other: t("dashboard.categoryOther"),
    };
    return labels[category] || category;
  };

  const getCategoryEmoji = (category: string): string => {
    const emojis: Record<string, string> = {
      household: "🏠",
      school: "📚",
      selfCare: "🧼",
      other: "⭐",
    };
    return emojis[category] || "⭐";
  };

  // Filter tasks by date range for kid dashboard
  const filterKidTasksByDate = (taskList: typeof myTasks) =>
    filterKidTasksByDateUtil(taskList, kidTaskFilter);

  // Sort tasks by type: regular < multi-assignment < shared, then by due date and title
  const sortKidTasksWithinCategory = (taskList: typeof myTasks) => {
    return [...taskList].sort((a, b) => {
      // Task type priority: 0 = regular, 1 = multi-assignment, 2 = shared
      const getTaskTypePriority = (task: typeof myTasks[0]) => {
        if (task.isSharedTask) return 2;
        // Multi-assignment tasks have assignedMemberCompletions array with > 1 members
        if ((task as any).assignedMemberCompletions && (task as any).assignedMemberCompletions.length > 1) return 1;
        return 0;
      };
      
      const priorityA = getTaskTypePriority(a);
      const priorityB = getTaskTypePriority(b);
      
      if (priorityA !== priorityB) return priorityA - priorityB;
      
      // Secondary sort by due date (tasks with due dates first, then by date)
      const dueDateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
      const dueDateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
      if (dueDateA !== dueDateB) return dueDateA - dueDateB;
      
      // Tertiary sort by title
      return a.title.localeCompare(b.title);
    });
  };

  // Group tasks by category
  const groupKidTasksByCategory = (taskList: typeof myTasks) => {
    const groups: Record<string, typeof myTasks> = {};
    
    taskList.forEach(task => {
      const category = getTaskCategory(task.iconEmoji);
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(task);
    });
    
    const categoryOrder = ["household", "school", "selfCare", "other"];
    const sortedGroups: Record<string, typeof myTasks> = {};
    
    categoryOrder.forEach(cat => {
      if (groups[cat] && groups[cat].length > 0) {
        // Sort tasks within each category
        sortedGroups[cat] = sortKidTasksWithinCategory(groups[cat]);
      }
    });
    
    return sortedGroups;
  };

  const fixedAppointmentTasks = sortFixedAppointments(
    appointmentTasks
      .map(appointment => tasks.find(task => task.id === appointment.id) || appointment as TaskWithMeta)
      .filter(task =>
        task.status === "active"
        && isFixedAppointment(task)
        && isTaskAssignedToMember(task, member.id)
        && String(task.dueDate).slice(0, 10) >= getLocalDateKey()
      ),
  );
  const nextAppointmentTask = fixedAppointmentTasks[0];
  const remainingAppointmentTasks = fixedAppointmentTasks.slice(1, 4);
  const importantMyTasks = myTasks.filter(t => (t as any).isImportant && !isFixedAppointment(t));
  const regularMyTasks = myTasks.filter(t => !(t as any).isImportant && !isFixedAppointment(t));
  const filteredKidTasks = filterKidTasksByDate(regularMyTasks);
  const groupedKidTasks = groupKidTasksByCategory(filteredKidTasks);

  const toggleCategory = (category: string) => {
    setCollapsedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(category)) {
        newSet.delete(category);
      } else {
        newSet.add(category);
      }
      localStorage.setItem("herokids_kid_collapsed_categories", JSON.stringify([...newSet]));
      return newSet;
    });
  };

  // ---------- Fokus member board (web, Family Pro, active only) ----------
  const fokusOn = fokusState.active && !showKidStarter;
  const fv = (view: "tasks" | "rewards" | "community") => !fokusOn || fokusView === view;
  const duoV2SplitActive = !fokusOn && !showKidStarter && isDuoUnfolded;
  const kidHubV2Active = !fokusOn && (isPhoneV2Viewport || isDuoUnfolded);
  const anyPhoneHubActive = kidHubV2Active;
  const effectiveHubView: KidHubView = duoV2SplitActive && hubView === "home" ? "tasks" : hubView;
  const showHubSection = (
    sec: "join" | "rewards" | "treasure" | "minigames" | "tasks" | "goals" | "pinboard" | "bonuses" | "leaderboard",
  ) => {
    if (!anyPhoneHubActive) return true;
    if (effectiveHubView !== "home") return sec === effectiveHubView;
    // On Kid Hub V2 home: Mitmachen renders directly inside KidHubV2Home above Schatztruhe
    // whenever shared rewards exist; all other long sections stay hidden on home.
    return false;
  };
  const unseenTreasureCount = (() => {
    void treasureSeenTick;
    if (!member) return 0;
    return countUnseenTreasureRedemptions(member.id, [
      ...myRedemptions,
      ...joinedSharedRewards,
    ]);
  })();
  const kidHubPendingTasksCount = member
    ? myTasks.filter(t => getKidTaskState(t, member.id).isPending).length
    : 0;
  const kidHubOpenTasksCount = member
    ? myTasks.filter(t => getKidTaskState(t, member.id).isActionable).length
    : 0;

  const legacyBoard = (
    <>
      {/* Content — paddingTop pushes below fixed header, #root handles scrolling like parent dashboard */}
      <div style={{ paddingTop: fokusOn ? 0 : 'calc(var(--header-h) + var(--sat, env(safe-area-inset-top)))' }}>
      <div className={`container mx-auto max-w-7xl pt-4 pb-[calc(8rem+env(safe-area-inset-bottom))] relative${showKidStarter && scrollableStarter ? " lc-web-start-container" : ""}`} style={{ paddingTop: showKidStarter && scrollableStarter ? 0 : undefined, paddingLeft: 'max(1rem, env(safe-area-inset-left))', paddingRight: 'max(1rem, env(safe-area-inset-right))' }}>
      <div className="lc-dashboard-responsive-layout grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
      <div className={`${showKidStarter || fokusOn || kidHubV2Active ? "lg:col-span-3" : "lg:col-span-2"} space-y-8 min-w-0 overflow-hidden`}>
        {showKidStarter ? (
          <><ChildStarterBackdrop />
          <ChildStarterHeroes
            key={`${member.id}:${kidStart.options.map(option => option.id).join(",")}`}
            options={kidStart.options}
            starsFound={member.starsFound ?? 0}
            selecting={kidStart.selecting}
            transitioning={!kidStart.pending && !kidStart.selecting}
            error={kidStart.error}
            onChoose={skinId => {
              setKidStarterSelection({ memberId: member.id, skinId });
              kidStart.choose(skinId);
            }}
            legacyCount={new Set((member.earnedLegacySkinIds ?? []).filter(isLegacySkin)).size}
            rewardCount={new Set([...myRedemptions, ...joinedSharedRewards].map(reward => String(reward.id))).size}
          /></>
        ) : fokusOn ? null : (<>
        {/* Little Champs Logo (cartoon brand art; replaced by a calm greeting in Fokus) */}
        {fokusState.active && (
          <div className="fk-member-greeting" data-testid="fokus-member-greeting">
            <FokusAvatar name={member.displayName} color={member.color} size="lg" />
            <div className="min-w-0">
              <h1 className="fk-h1">{t("fokus.hello", { name: member.displayName })}</h1>
              <p className="fk-sub">{t("fokus.dayAtGlance")}</p>
            </div>
          </div>
        )}
        {!anyPhoneHubActive && (
        <>
        <div className={fokusActive ? "hidden" : "flex justify-center"}>
          <img 
            src={logoUrl} 
            alt="Little Champs Logo" 
            className="h-36 w-auto object-contain"
            data-testid="img-kid-dashboard-logo"
          />
        </div>

        {/* Hero Header */}
        <div>
          <div className="py-4">
            <div className="flex items-center justify-between flex-wrap gap-5">
              <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap w-full min-w-0">
                <button
                  onClick={() => { setMemberToEdit(member); setEditMemberDialogOpen(true); }}
                  className={`${fokusActive ? "hidden" : ""} flex-shrink-0 rounded-full cursor-pointer hover-elevate`}
                  data-testid="button-avatar-profile-large-kid"
                >
                  <WinnerAvatar memberId={member.id}>
                    <Avatar className="h-20 w-20 shadow-lg" style={{ borderWidth: "4px", borderStyle: "solid", borderColor: member.color }}>
                      <AvatarImage src={getAvatarUrl(member.activeSkinId, member.avatarUrl, member.useCustomAvatar, member.updatedAt)} />
                      <AvatarFallback style={{ backgroundColor: member.color }} className="text-3xl font-bold text-white">
                        {member.displayName[0]}
                      </AvatarFallback>
                    </Avatar>
                  </WinnerAvatar>
                </button>
                {streak > 0 && (
                  <div className="flex items-center gap-2">
                    <Flame className="h-6 w-6 text-orange-500" />
                    <span className="text-base font-bold">{t("kidDashboard.dayStreak", { count: streak })}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0" data-testid="kid-dashboard-layout-toolbar">
                {/* Star Counter - Links to Skins Gallery (collection; hidden in Fokus) */}
                {!fokusActive && <Link href="/skins">
                  <div className="flex items-center gap-1.5 sm:gap-2 bg-gradient-to-r from-yellow-500/60 to-orange-500/60 px-2.5 sm:px-4 py-2 rounded-xl border border-yellow-400/65 cursor-pointer hover:from-yellow-500/75 hover:to-orange-500/75 transition-colors whitespace-nowrap shrink-0" data-testid="link-stars-to-skins">
                    <Star className="h-5 w-5 sm:h-6 sm:w-6 fill-yellow-400 text-yellow-400 shrink-0" />
                    <span className="text-base sm:text-xl font-bold leading-none" style={{ fontFamily: "Fredoka, sans-serif" }} data-testid="text-stars-found">
                      {member.starsFound ?? 0}/{TOTAL_HIDDEN_STARS}
                    </span>
                  </div>
                </Link>}
                {showMinigames && (
                  <MinigamesHeaderPill
                    memberId={member.id}
                    starsFound={member.starsFound ?? 0}
                    variant="kid"
                  />
                )}
                <button
                  data-testid="button-scroll-to-pinboard-kid"
                  className={`${isNativePlatform() ? "" : "lg:hidden"} flex items-center justify-center bg-card px-2.5 sm:px-3 py-2 rounded-xl border border-border cursor-pointer hover-elevate shrink-0`}
                  onClick={() => {
                    const el = document.getElementById("pinboard");
                    if (el) scrollToPinboard(el);
                  }}
                >
                  <MessageSquare className="h-5 w-5" />
                </button>
                <div className="ml-auto flex-shrink-0">
                  <KidDashboardViewToggle
                    view={kidDashboardView}
                    onChange={setKidDashboardView}
                    gridLabel={t("kidDashboard.gridView")}
                    listLabel={t("kidDashboard.listView")}
                  />
                </div>
                </div>
              </div>
              <div className="lc-kid-points-card bg-card p-4 rounded-2xl border min-w-[220px]">
                <p className="text-xs text-muted-foreground mb-2 font-medium text-center">{t("kidDashboard.yourPoints")}</p>
                <div className="space-y-2">
                  <div className="text-center pb-2 border-b border-border">
                    <p className="text-xs text-muted-foreground mb-0.5">{t("kidDashboard.totalEarned")}</p>
                    <div
                      className="text-3xl font-bold"
                      style={{ fontFamily: "Fredoka, sans-serif" }}
                      data-testid="text-total-earned"
                    >
                      {member.totalEarned.toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-muted-foreground">{t("kidDashboard.available")}</span>
                    <span className="text-lg font-bold" data-testid="text-total-points">
                      {member.totalPoints.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        </>
        )}
        </>)}

        <ParentStartContentGate locked={showKidStarter} className={anyPhoneHubActive ? "space-y-6 pt-1" : "space-y-8"} data-testid="kid-start-lower-content">

        {kidHubV2Active && (hubView === "home" || duoV2SplitActive) && (
          <div className="space-y-6 min-w-0" data-testid="duo-v2-master-pane">
            <KidHubV2Home
              memberId={member.id}
              displayName={member.displayName}
              memberColor={member.color}
              activeSkinId={member.activeSkinId || STARTER_SKIN_ID}
              avatarUrl={member.avatarUrl}
              useCustomAvatar={(member as any).useCustomAvatar}
              updatedAt={(member as any).updatedAt}
              starsFound={member.starsFound ?? 0}
              totalPoints={member.totalPoints}
              totalEarned={member.totalEarned}
              showMinigames={showMinigames}
              showLeaderboard={Boolean(familyData?.showLeaderboard)}
              openTasksCount={kidHubOpenTasksCount}
              pendingTasksCount={kidHubPendingTasksCount}
              totalRewardsCount={activeRewards.length}
              redeemableRewardsCount={activeRewards.filter(r => currentPoints >= r.pointThreshold).length}
              unseenTreasureCount={unseenTreasureCount}
              openPollsCount={kidPolls.polls.filter(p => !p.closedAt).length}
              joinableRewards={joinableRewards.map((shared) => {
                const hasJoined =
                  shared.participants.some(p => p.memberId === member.id) ||
                  justJoinedIds.has(String(shared.id));
                const initiatorMember = familyMembers.find(m => m.id === shared.memberId);
                const totalParticipants = shared.participants.length + 2;
                const pointsPerPerson = Math.ceil(
                  ((shared as any).originalPointsSpent ?? shared.reward.pointThreshold) / totalParticipants,
                );
                return {
                  id: String(shared.id),
                  rewardTitle: shared.reward?.title || t("kidDashboard.reward"),
                  rewardDescription:
                    shared.reward?.description ||
                    rewards.find(r => r.id === shared.rewardId)?.description ||
                    null,
                  initiatorName: initiatorMember?.displayName || "",
                  originalPointsSpent: (shared as any).originalPointsSpent ?? shared.reward.pointThreshold,
                  pointsPerPerson,
                  participantCount: shared.participants.length + 1,
                  hasJoined,
                  canAfford: (member.totalPoints ?? 0) >= pointsPerPerson,
                };
              })}
              isJoiningReward={joinSharingMutation.isPending}
              onJoinReward={(sharedId) => {
                setJustJoinedIds(prev => new Set([...prev, sharedId]));
                joinSharingMutation.mutate(sharedId);
              }}
              onEditProfile={() => {
                setMemberToEdit(member);
                setEditMemberDialogOpen(true);
              }}
              onSelectView={(v) => selectHubView(v)}
            />
            {kidPolls.polls.some(p => !p.closedAt) && (
              <div className="lc-v2-polls-wrap mx-auto w-full max-w-xl">
                <FamilyPollsSection key={member.id} member={member} polls={kidPolls.polls.filter(p => !p.closedAt)} variant="kid" isError={kidPolls.isError} onRetry={() => kidPolls.refetch()} />
              </div>
            )}
          </div>
        )}

        {anyPhoneHubActive && effectiveHubView !== "home" && (
          <KidHubBackBar
            onBack={() => selectHubView("home")}
            hideBackButton={duoV2SplitActive}
            rightSlot={
              effectiveHubView === "tasks" || effectiveHubView === "rewards" ? (
                <KidDashboardViewToggle
                  view={kidDashboardView}
                  onChange={setKidDashboardView}
                  gridLabel={t("kidDashboard.gridView")}
                  listLabel={t("kidDashboard.listView")}
                />
              ) : undefined
            }
          />
        )}

        {/* Active Shared Rewards Section - From other family members */}
        {fv("rewards") && showHubSection("join") && joinableRewards.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <JoinableRewardsIcon />
              <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "Fredoka, sans-serif", textShadow: "0 2px 4px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.6), 0 0 20px rgba(0,0,0,0.4)" }}>
                {t("kidDashboard.joinableRewards")}
              </h2>
            </div>
            <JoinableRewardsGrid count={joinableRewards.length} compact={kidDashboardView === "grid"}>
              {joinableRewards
                .map((shared, index) => {
                  const hasJoined = shared.participants.some(p => p.memberId === member?.id) || justJoinedIds.has(String(shared.id));
                  const initiatorMember = familyMembers.find(m => m.id === shared.memberId);

                  const joinRarity = hasJoined ? "LEGENDARY" : "SPECIAL";
                  const joinRarityColors = {
                    LEGENDARY: { glow: "rgba(251,191,36,0.15)", border: "rgba(251,191,36,0.22)", icon: "#d97706", iconBg: "rgba(251,191,36,0.1)", chip: "rgba(251,191,36,0.12)", chipText: "#d97706", cardBg: "linear-gradient(160deg,#161008 0%,#1e1408 40%,#130e06 100%)" },
                    SPECIAL:   { glow: "rgba(96,165,250,0.13)", border: "rgba(96,165,250,0.2)", icon: "#3b82f6", iconBg: "rgba(59,130,246,0.1)", chip: "rgba(59,130,246,0.12)", chipText: "#60a5fa", cardBg: "linear-gradient(160deg,#080d18 0%,#0d1528 40%,#060a14 100%)" },
                  };
                  const jrc = joinRarityColors[joinRarity];
                  const JoinIcon = hasJoined ? Trophy : Users;

                  return (
                    <div key={shared.id} className="lc-kid-joinable-reward-card" style={{ borderRadius: "20px", background: jrc.cardBg, border: `2px solid ${jrc.border}`, boxShadow: `0 0 18px ${jrc.glow}, 0 6px 20px rgba(0,0,0,0.6), 0 2px 6px rgba(0,0,0,0.4)`, overflow: "hidden" }}>
                      <div style={{ padding: "14px 14px 16px" }}>
                        {/* Icon zone */}
                        <div className="lc-joinable-icon-zone" style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
                          <div className="lc-kid-joinable-reward-icon" style={{ width: 70, height: 70, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", background: jrc.iconBg, border: `2px solid ${jrc.border}`, boxShadow: `0 0 20px ${jrc.glow}` }}>
                            <JoinIcon style={{ width: 32, height: 32, color: jrc.icon }} />
                          </div>
                        </div>

                        {/* Title */}
                        <h3 className="lc-kid-joinable-reward-title" style={{ fontFamily: "Fredoka, sans-serif", fontSize: 17, fontWeight: 700, color: "#fff", textAlign: "center", marginBottom: 10, textShadow: "0 1px 4px rgba(0,0,0,0.7)", lineHeight: 1.2 }}>
                          {shared.reward?.title || t("kidDashboard.reward")}
                        </h3>

                        {/* Stat chips */}
                        <div className="lc-joinable-stats" style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap", marginBottom: 10 }}>
                          <div className="lc-kid-joinable-reward-chip" style={{ background: jrc.chip, border: `1px solid ${jrc.border}`, borderRadius: 20, padding: "3px 10px" }}>
                            <span className="lc-kid-joinable-reward-chip-text" style={{ fontSize: 13, color: jrc.chipText, fontWeight: 700 }}>★ {shared.originalPointsSpent}</span>
                          </div>
                          <div className="lc-kid-joinable-reward-chip" style={{ background: "rgba(99,102,241,0.18)", border: "1px solid rgba(99,102,241,0.4)", borderRadius: 20, padding: "3px 10px", display: "flex", alignItems: "center", gap: 4 }}>
                            <Users style={{ width: 10, height: 10, color: "#a5b4fc" }} />
                            <span className="lc-kid-joinable-reward-chip-text" style={{ fontSize: 12, color: "#a5b4fc", fontWeight: 600 }}>{t("kidDashboard.participants", { count: shared.participants.length + 1 })}</span>
                          </div>
                          {hasJoined && <div style={{ background: "rgba(34,197,94,0.18)", border: "1px solid rgba(34,197,94,0.45)", borderRadius: 20, padding: "3px 10px" }}><span style={{ fontSize: 12, color: "#4ade80", fontWeight: 600 }}>{t("kidDashboard.shared")}</span></div>}
                        </div>

                        {/* Initiator */}
                        {fokusActive && (
                          <FokusParticipants
                            members={[
                              ...(initiatorMember ? [{ memberId: initiatorMember.id, displayName: initiatorMember.displayName }] : []),
                              ...shared.participants.map(p => ({ memberId: p.memberId, displayName: p.member.displayName })),
                            ]}
                            currentMemberId={member?.id}
                          />
                        )}
                        {initiatorMember && (
                          <div className="lc-joinable-people" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginBottom: shared.participants.length > 0 ? 8 : 0 }}>
                            <span className="lc-kid-joinable-reward-label" style={{ fontSize: 11, color: "#94a3b8" }}>{t("kidDashboard.with")}</span>
                            <div className="lc-kid-joinable-reward-person" style={{ display: "flex", alignItems: "center", gap: 4, background: "rgba(255,255,255,0.08)", borderRadius: 20, padding: "2px 8px 2px 3px" }}>
                              <Avatar className="h-4 w-4">
                                <AvatarImage src={getAvatarUrl(initiatorMember.activeSkinId, initiatorMember.avatarUrl, (initiatorMember as any).useCustomAvatar, (initiatorMember as any).updatedAt)} />
                                <AvatarFallback className="text-xs text-white font-bold" style={{ backgroundColor: initiatorMember.color, fontSize: 8 }}>{initiatorMember.displayName[0]}</AvatarFallback>
                              </Avatar>
                              <span className="lc-kid-joinable-reward-person-name" style={{ fontSize: 11, color: "#e2e8f0", fontWeight: 600 }}>{initiatorMember.displayName}</span>
                            </div>
                          </div>
                        )}

                        {/* Participants */}
                        {shared.participants.length > 0 && (
                          <div className="lc-joinable-people" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                            {shared.participants.map(p => (
                              <div key={p.id} className="lc-kid-joinable-reward-person" style={{ display: "flex", alignItems: "center", gap: 4, background: "rgba(255,255,255,0.08)", borderRadius: 20, padding: "2px 8px 2px 3px" }}>
                                <Avatar className="h-4 w-4">
                                  <AvatarImage src={getAvatarUrl(p.member.activeSkinId, p.member.avatarUrl, (p.member as any).useCustomAvatar, (p.member as any).updatedAt)} />
                                  <AvatarFallback className="text-xs text-white font-bold" style={{ backgroundColor: p.member.color, fontSize: 8 }}>{p.member.displayName[0]}</AvatarFallback>
                                </Avatar>
                                <span className="lc-kid-joinable-reward-person-name" style={{ fontSize: 11, color: "#e2e8f0", fontWeight: 600 }}>{p.member.displayName}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Join Button */}
                        {!hasJoined ? (() => {
                          const totalParticipants = shared.participants.length + 2;
                          const pointsPerPerson = Math.ceil(((shared as any).originalPointsSpent ?? shared.reward.pointThreshold) / totalParticipants);
                          const myPoints = member?.totalPoints ?? 0;
                          const canAfford = myPoints >= pointsPerPerson;
                          return (
                            <div className="lc-joinable-action space-y-1.5">
                              {!canAfford && (
                                <p style={{ fontSize: 11, color: "#f87171", textAlign: "center", fontWeight: 600 }}>
                                  {`Nicht genug Punkte — du brauchst ${pointsPerPerson}, hast ${myPoints}.`}
                                </p>
                              )}
                              <Button
                                className="w-full gap-2 font-bold text-white"
                                onClick={() => {
                                  const idStr = String(shared.id);
                                  setJustJoinedIds(prev => new Set([...prev, idStr]));
                                  joinSharingMutation.mutate(shared.id);
                                }}
                                disabled={joinSharingMutation.isPending || !canAfford}
                                data-testid={`button-join-${shared.id}`}
                                style={{ height: 40, borderRadius: 12, background: canAfford ? "linear-gradient(135deg, #1d4ed8, #3b82f6)" : "rgba(100,100,120,0.4)", boxShadow: canAfford ? "0 4px 14px rgba(59,130,246,0.45)" : "none" }}
                              >
                                <UserPlus className="h-4 w-4" />
                                {canAfford ? t("kidDashboard.joinFree") : `${pointsPerPerson} Punkte nötig`}
                              </Button>
                            </div>
                          );
                        })() : (
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.35)", borderRadius: 12, padding: "8px 12px" }}>
                            <CheckCircle2 style={{ width: 16, height: 16, color: "#4ade80" }} />
                            <span style={{ fontSize: 13, color: "#4ade80", fontWeight: 700 }}>{t("kidDashboard.shared")}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
            </JoinableRewardsGrid>
          </div>
        )}

        {/* Rewards Section */}
        <div className={`space-y-4 mb-4${fv("rewards") && showHubSection("rewards") ? "" : " hidden"}`} id="section-rewards">
          {anyPhoneHubActive ? (
            <div className="flex items-center justify-center mb-4">
              <div className="h-32 w-32 flex items-center justify-center flex-shrink-0 -my-3">
                <img src="/nav-icons/shop.png" alt="" className="w-full h-full object-contain drop-shadow-lg" />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-24 w-24 flex items-center justify-center flex-shrink-0 -my-2">
                  <img src="/nav-icons/shop.png" alt="" className="w-full h-full object-contain drop-shadow-sm" />
                </div>
                <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "Fredoka, sans-serif", textShadow: "0 2px 4px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.6), 0 0 20px rgba(0,0,0,0.4)" }}>
                  {t("kidDashboard.rewards")}
                </h2>
              </div>
              {activeRewards.length > (kidDashboardView === "grid" ? 4 : 3) && (
                <Button variant="ghost" size="icon" asChild className={`bg-card border-2 border-border shadow-sm text-foreground flex-shrink-0${activeRewards.length === 4 ? " lc-rewards-four-only-link" : ""}`} data-testid="button-view-all-rewards-board">
                  <Link href="/rewards-board" onClick={() => sessionStorage.setItem("dashboardScrollTarget", "section-rewards")}>
                    <ChevronRight className="h-5 w-5" />
                  </Link>
                </Button>
              )}
            </div>
          )}

          {activeRewards.length === 0 ? (
            <Card className="lc-empty-state p-8 text-center bg-card rounded-2xl">
              <Gift className="lc-empty-state-icon h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <p className="lc-empty-state-description text-lg text-muted-foreground">{t("kidDashboard.noRewardsYet")}</p>
              <p className="lc-empty-state-description text-sm text-muted-foreground mt-2">{t("kidDashboard.parentsCanCreate")}</p>
            </Card>
          ) : anyPhoneHubActive ? (
            <div
              className={kidDashboardView === "grid" ? "grid grid-cols-2 gap-2.5" : "grid grid-cols-1 gap-3"}
              data-testid="list-kid-rewards-v2-shop"
              data-layout={kidDashboardView}
            >
              {activeRewards.map((reward) => (
                <RewardCard
                  key={reward.id}
                  reward={reward}
                  currentPoints={currentPoints}
                  member={member}
                  v2Mode={true}
                  isGrid={kidDashboardView === "grid"}
                />
              ))}
            </div>
          ) : (
            <KidRewardGrid compact={kidDashboardView === "grid"} section="rewards" listClassName="lc-dashboard-rewards-grid space-y-4">
              {activeRewards.slice(0, 4).map((reward, index) => (
                <div key={reward.id} className={index === 3 ? "lc-rewards-mobile-fourth" : undefined}>
                  <RewardCard reward={reward} currentPoints={currentPoints} member={member} />
                </div>
              ))}
            </KidRewardGrid>
          )}
        </div>

        {/* My Redeemed Rewards Section */}
        {fv("rewards") && showHubSection("treasure") && (myRedemptions.length > 0 || joinedSharedRewards.length > 0) && (
          <div className="space-y-4 mb-8" id="section-my-rewards">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-24 w-24 flex items-center justify-center flex-shrink-0 -my-2">
                  <img src="/nav-icons/chest-closed.png" alt="" className="w-full h-full object-contain drop-shadow-sm" />
                </div>
                <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "Fredoka, sans-serif", textShadow: "0 2px 4px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.6), 0 0 20px rgba(0,0,0,0.4)" }}>
                  {t("kidDashboard.myRewards")}
                </h2>
              </div>
              <Button variant="ghost" size="icon" asChild className="bg-card border-2 border-border shadow-sm text-foreground flex-shrink-0" data-testid="button-view-all-rewards">
                <Link href="/my-rewards" onClick={() => sessionStorage.setItem("dashboardScrollTarget", "section-my-rewards")}>
                  <ChevronRight className="h-5 w-5" />
                </Link>
              </Button>
            </div>
            {dashboardLastTwo.length > 0 && (
            <KidRewardGrid compact={kidDashboardView === "grid"} section="treasure" listClassName="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {dashboardLastTwo.filter((r: any) => r._isOwn).map((redemption: any, index: number) => {
                const typed = redemption as RedemptionWithDetails;
                const participants: any[] = (typed as any).sharingParticipants || [];
                const isSharing = typed.sharingStatus === "sharing_active";
                const isFinalized = typed.sharingStatus === "sharing_finalized";
                const isOnTrialKd = !!(familyData?.trialEndsAt && new Date(familyData.trialEndsAt) > new Date());
                const canShare = (typed as any).reward?.shareable !== false && typed.status !== "completed" && typed.sharingStatus === "not_shared" && (canUseSharedRewards(familyData?.subscriptionTier) || isOnTrialKd);
                const canFinalize = isSharing && participants.length > 0;
                const canCancelSharing = isSharing; // Can cancel anytime while sharing is active
                const canCancel = typed.status !== "completed" && typed.sharingStatus === "not_shared";

                const isCompleted = typed.status === "completed";
                const isApproved = typed.status === "approved";
                // All purchased rewards are always LEGENDARY (gold) — exact Schatztruhe intensity
                const rc = { glow: "rgba(251,191,36,0.35)", border: "rgba(251,191,36,0.55)", iconBg: "rgba(251,191,36,0.18)", textColor: "#fbbf24" };

                return (
                  <div
                    key={redemption.id}
                    className="lc-purchased-reward-card rounded-2xl overflow-hidden"
                    style={{
                      background: "linear-gradient(160deg, rgba(30,20,10,0.92) 0%, rgba(20,15,8,0.97) 100%)",
                      border: `1.5px solid ${rc.border}`,
                      boxShadow: `0 0 0 1px rgba(255,255,255,0.04) inset, 0 8px 32px ${rc.glow.replace("0.35","0.28")}, 0 12px 48px ${rc.glow.replace("0.35","0.14")}, 0 4px 24px ${rc.glow}`,
                    }}
                  >
                    {/* Icon zone */}
                    <div className="lc-purchased-reward-icon-zone flex justify-center pt-5 pb-3 relative">
                      <Sparkles className="absolute left-5 top-4 h-3.5 w-3.5 opacity-40" style={{ color: rc.textColor }} />
                      <Sparkles className="absolute right-5 top-5 h-3 w-3 opacity-30" style={{ color: rc.textColor }} />
                      <div
                        className="lc-purchased-reward-icon h-16 w-16 rounded-full flex items-center justify-center overflow-hidden"
                        style={{ background: rc.iconBg, boxShadow: `0 0 28px ${rc.glow}, 0 0 8px ${rc.glow}` }}
                      >
                        <RewardIconDisplay icon={typed.rewardIconEmoji} imgClassName="w-10 h-10 object-contain drop-shadow-sm" textClassName="text-3xl leading-none" />
                      </div>
                    </div>

                    {/* Content zone */}
                    <div className="lc-purchased-reward-content px-4 pb-4 space-y-3">
                      <h3 className="lc-purchased-reward-title font-black text-xl text-center text-white leading-tight" style={{ fontFamily: "Fredoka, sans-serif", textShadow: `0 1px 8px ${rc.glow}` }}>
                        {typed.rewardTitle || t("kidDashboard.reward")}
                      </h3>

                      {/* Stats chips */}
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <div className="lc-purchased-reward-points flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold" style={{ background: rc.iconBg, color: rc.textColor, border: `1px solid ${rc.border}` }}>
                          <Coins className="h-3.5 w-3.5" />
                          <span>{t("myRewards.pointsSpent", { count: typed.pointsSpent })}</span>
                        </div>
                        <div className="lc-purchased-reward-date flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-white/5 text-white/60 border border-white/10">
                          <span>{typed.redeemedAt ? new Date(typed.redeemedAt).toLocaleDateString() : "-"}</span>
                        </div>
                      </div>

                      {/* Status badges */}
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <div
                          className={`lc-purchased-reward-status ${isCompleted ? "lc-purchased-reward-status-completed" : ""} flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold`}
                          data-testid={`badge-status-dashboard-${typed.id}`}
                          style={{ background: isCompleted ? "rgba(34,197,94,0.15)" : "rgba(255,255,255,0.08)", color: isCompleted ? "#4ade80" : "rgba(255,255,255,0.7)", border: isCompleted ? "1px solid rgba(34,197,94,0.4)" : "1px solid rgba(255,255,255,0.15)" }}
                        >
                          {isCompleted ? (
                            <><CheckCircle2 className="h-3.5 w-3.5" />{t("kidDashboard.fulfilled")}</>
                          ) : isApproved ? (
                            <><Clock className="h-3.5 w-3.5" />{t("kidDashboard.waiting")}</>
                          ) : (
                            <><Clock className="h-3.5 w-3.5" />{t("kidDashboard.pending")}</>
                          )}
                        </div>
                        {isSharing && (
                          <div className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold bg-violet-500/15 text-violet-300 border border-violet-400/30">
                            <Users className="h-3.5 w-3.5" />{t("kidDashboard.beingShared")}
                          </div>
                        )}
                        {isFinalized && (
                          <div className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold bg-white/5 text-white/60 border border-white/10">
                            <CheckCircle2 className="h-3.5 w-3.5" />{t("kidDashboard.shared")}
                          </div>
                        )}
                      </div>

                      {/* Participants */}
                      {participants.length > 0 && (
                        <div className="flex items-center gap-2 flex-wrap rounded-xl px-3 py-2 bg-white/5 border border-white/10">
                          <div className="flex items-center gap-1.5 text-xs text-white/50">
                            <Users className="h-3.5 w-3.5" />
                            <span>{t("kidDashboard.with")}:</span>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {participants.map((p: any) => (
                              <div key={p.id} className="flex items-center gap-1.5">
                                <Avatar className="h-6 w-6 border-2 border-white/20">
                                  <AvatarImage src={getAvatarUrl(p.activeSkinId, p.avatarUrl, p.useCustomAvatar, p.updatedAt)} />
                                  <AvatarFallback className="text-xs font-bold text-white" style={{ backgroundColor: p.color }}>{p.displayName[0]}</AvatarFallback>
                                </Avatar>
                                <span className="text-sm font-semibold text-white/80">{p.displayName}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Action buttons */}
                      {(canCancel || canShare || canFinalize || canCancelSharing) && (
                        <div className="lc-purchased-reward-actions flex flex-col gap-2">
                          {canCancel && (
                            <Button variant="outline" className="w-full gap-1.5 h-11 rounded-xl border-red-500/30 text-red-400 bg-red-500/10 font-bold" onClick={() => cancelRedemptionMutation.mutate(typed.id)} disabled={cancelRedemptionMutation.isPending} data-testid={`button-cancel-redemption-kid-${typed.id}`}>
                              <X className="h-3.5 w-3.5" />
                              {t("rewardsBoard.cancelRedemption")}
                            </Button>
                          )}
                          {canShare && (
                            <Button className="w-full gap-1.5 h-11 rounded-xl font-bold" style={{ background: `linear-gradient(135deg, ${rc.textColor}33, ${rc.textColor}22)`, border: `1px solid ${rc.border}`, color: rc.textColor }} onClick={() => startSharingMutation.mutate(typed.id)} disabled={startSharingMutation.isPending} data-testid={`button-start-share-${typed.id}`}>
                              <Share2 className="h-3.5 w-3.5" />{t("kidDashboard.startSharing")}
                            </Button>
                          )}
                          {canCancelSharing && (
                            <Button variant="outline" className="lc-purchased-reward-cancel-share w-full gap-1.5 h-11 rounded-xl border-white/20 text-white/70 font-bold" onClick={() => cancelSharingMutation.mutate(typed.id)} disabled={cancelSharingMutation.isPending} data-testid={`button-cancel-share-${typed.id}`}>
                              <X className="h-3.5 w-3.5" />{t("kidDashboard.cancelSharing")}
                            </Button>
                          )}
                          {canFinalize && (
                            <Button className="w-full gap-1.5 h-11 rounded-xl font-bold" onClick={() => finalizeSharingMutation.mutate(typed.id)} disabled={finalizeSharingMutation.isPending} data-testid={`button-finalize-${typed.id}`}>
                              <CheckCircle2 className="h-3.5 w-3.5" />{t("kidDashboard.finalize")}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Joined shared rewards (this member is a participant, not initiator) */}
              {dashboardLastTwo.filter((r: any) => !r._isOwn).map((joined: any, index: number) => {
                const myParticipation = joined.sharingParticipants?.find((p: any) => p.memberId === member?.id);
                const initiatorMember = familyMembers.find(m => m.id === joined.memberId);
                const isFinalized = joined.sharingStatus === "sharing_finalized";

                const jIsCompleted = joined.status === "completed";
                const jIsApproved = joined.status === "approved";
                // All joined shared rewards are always LEGENDARY (gold) — exact Schatztruhe intensity
                const jRc = { glow: "rgba(251,191,36,0.35)", border: "rgba(251,191,36,0.55)", iconBg: "rgba(251,191,36,0.18)", textColor: "#fbbf24" };

                return (
                  <div
                    key={`joined-${joined.id}`}
                    className="lc-purchased-reward-card rounded-2xl overflow-hidden"
                    style={{
                      background: "linear-gradient(160deg, rgba(30,20,10,0.92) 0%, rgba(20,15,8,0.97) 100%)",
                      border: `1.5px solid ${jRc.border}`,
                      boxShadow: `0 0 0 1px rgba(255,255,255,0.04) inset, 0 8px 32px ${jRc.glow.replace("0.35","0.28")}, 0 12px 48px ${jRc.glow.replace("0.35","0.14")}, 0 4px 24px ${jRc.glow}`,
                    }}
                  >
                    {/* Icon zone */}
                    <div className="lc-purchased-reward-icon-zone flex justify-center pt-5 pb-3 relative">
                      <Sparkles className="absolute left-5 top-4 h-3.5 w-3.5 opacity-40" style={{ color: jRc.textColor }} />
                      <Sparkles className="absolute right-5 top-5 h-3 w-3 opacity-30" style={{ color: jRc.textColor }} />
                      <div
                        className="lc-purchased-reward-icon h-16 w-16 rounded-full flex items-center justify-center overflow-hidden"
                        style={{ background: jRc.iconBg, boxShadow: `0 0 28px ${jRc.glow}, 0 0 8px ${jRc.glow}` }}
                      >
                        <RewardIconDisplay icon={joined.rewardIconEmoji} imgClassName="w-10 h-10 object-contain drop-shadow-sm" textClassName="text-3xl leading-none" />
                      </div>
                    </div>

                    {/* Content zone */}
                    <div className="lc-purchased-reward-content px-4 pb-4 space-y-3">
                      <h3 className="lc-purchased-reward-title font-black text-xl text-center text-white leading-tight" style={{ fontFamily: "Fredoka, sans-serif", textShadow: `0 1px 8px ${jRc.glow}` }}>
                        {joined.rewardTitle || t("kidDashboard.reward")}
                      </h3>

                      {/* Stats chips */}
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        {myParticipation && (
                          <div className="lc-purchased-reward-points flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold" style={{ background: jRc.iconBg, color: jRc.textColor, border: `1px solid ${jRc.border}` }}>
                            <Coins className="h-3.5 w-3.5" />
                            <span>{t("myRewards.pointsSpent", { count: myParticipation.pointsContributed })}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold bg-violet-500/15 text-violet-300 border border-violet-400/30">
                          <Users className="h-3.5 w-3.5" />
                          <span>{isFinalized ? t("kidDashboard.shared") : t("kidDashboard.beingShared")}</span>
                        </div>
                      </div>

                      {/* Status badge */}
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <div
                          className={`lc-purchased-reward-status ${jIsCompleted ? "lc-purchased-reward-status-completed" : ""} flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold`}
                          style={{ background: jIsCompleted ? "rgba(34,197,94,0.15)" : "rgba(255,255,255,0.08)", color: jIsCompleted ? "#4ade80" : "rgba(255,255,255,0.7)", border: jIsCompleted ? "1px solid rgba(34,197,94,0.4)" : "1px solid rgba(255,255,255,0.15)" }}
                        >
                          {jIsCompleted ? (
                            <><CheckCircle2 className="h-3.5 w-3.5" />{t("kidDashboard.fulfilled")}</>
                          ) : jIsApproved ? (
                            <><Clock className="h-3.5 w-3.5" />{t("kidDashboard.waiting")}</>
                          ) : (
                            <><Clock className="h-3.5 w-3.5" />{t("kidDashboard.pending")}</>
                          )}
                        </div>
                      </div>

                      {/* Leave button — only when sharing is still active (not yet finalized) */}
                      {!isFinalized && (
                        <Button
                          variant="outline"
                          className="w-full gap-2 rounded-xl font-bold border-red-500/40 text-red-400 bg-red-500/10 hover:bg-red-500/20"
                          onClick={() => leaveSharingMutation.mutate(joined.id)}
                          disabled={leaveSharingMutation.isPending}
                          data-testid={`button-leave-joined-${joined.id}`}
                        >
                          <LogOut className="h-4 w-4" />
                          {t("kidDashboard.leaveSharing")}
                        </Button>
                      )}

                      {/* All participants: initiator + other participants (excluding current member) */}
                      {initiatorMember && (
                        <div className="flex items-center gap-2 flex-wrap rounded-xl px-3 py-2 bg-white/5 border border-white/10">
                          <div className="flex items-center gap-1.5 text-xs text-white/50">
                            <Users className="h-3.5 w-3.5" />
                            <span>{t("kidDashboard.with")}:</span>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {/* Initiator */}
                            <div className="flex items-center gap-1.5">
                              <Avatar className="h-6 w-6 border-2 border-white/20">
                                <AvatarImage src={getAvatarUrl(initiatorMember.activeSkinId, initiatorMember.avatarUrl, (initiatorMember as any).useCustomAvatar, (initiatorMember as any).updatedAt)} />
                                <AvatarFallback className="text-xs font-bold text-white" style={{ backgroundColor: initiatorMember.color }}>{initiatorMember.displayName[0]}</AvatarFallback>
                              </Avatar>
                              <span className="text-sm font-semibold text-white/80">{initiatorMember.displayName}</span>
                            </div>
                            {/* Other participants (not the initiator — self is included) */}
                            {(joined.sharingParticipants || [])
                              .filter((p: any) => p.memberId !== joined.memberId)
                              .map((p: any) => {
                                const pm = familyMembers.find(m => m.id === p.memberId);
                                if (!pm) return null;
                                return (
                                  <div key={p.id} className="flex items-center gap-1.5">
                                    <Avatar className="h-6 w-6 border-2 border-white/20">
                                      <AvatarImage src={getAvatarUrl(pm.activeSkinId, pm.avatarUrl, (pm as any).useCustomAvatar, (pm as any).updatedAt)} />
                                      <AvatarFallback className="text-xs font-bold text-white" style={{ backgroundColor: pm.color }}>{pm.displayName[0]}</AvatarFallback>
                                    </Avatar>
                                    <span className="text-sm font-semibold text-white/80">{pm.displayName}</span>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </KidRewardGrid>
            )}
          </div>
        )}

        {/* Tasks Section */}
        <div className={fv("tasks") && showHubSection("tasks") ? "space-y-6" : "hidden"}>
          {/* Layout toggle is shared by the whole board, beside the star counter. */}
          {anyPhoneHubActive ? (
            <div className="flex items-center justify-center mb-2">
              <div className="h-32 w-32 flex items-center justify-center flex-shrink-0 -my-3">
                <img src="/nav-icons/clipboard.png" alt="" className="w-full h-full object-contain drop-shadow-lg" />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="h-24 w-24 flex items-center justify-center flex-shrink-0 -my-2">
                  <img src="/nav-icons/clipboard.png" alt="" className="w-full h-full object-contain drop-shadow-sm" />
                </div>
                <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "Fredoka, sans-serif", textShadow: "0 2px 4px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.6), 0 0 20px rgba(0,0,0,0.4)" }}>
                  {t("kidDashboard.tasks")}
                </h2>
              </div>
            </div>
          )}

          {/* Filter tabs row */}
           <div className="lc-kid-filter-row flex items-center gap-2">
             <div className="lc-kid-filter-rail flex gap-1 flex-wrap p-1.5 rounded-xl border border-border bg-card">
              <Button
                variant={kidTaskFilter === "daily" ? "default" : "ghost"}
                size="sm"
                onClick={() => setKidTaskFilter("daily")}
                 className={`lc-kid-filter-button text-xs px-3 ${kidTaskFilter !== "daily" ? "text-white/80 hover:text-white hover:bg-white/15" : ""}`}
                data-testid="button-kid-filter-daily"
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                {t("kidDashboard.filterDaily")}
              </Button>
              <Button
                variant={kidTaskFilter === "weekly" ? "default" : "ghost"}
                size="sm"
                onClick={() => setKidTaskFilter("weekly")}
                 className={`lc-kid-filter-button text-xs px-3 ${kidTaskFilter !== "weekly" ? "text-white/80 hover:text-white hover:bg-white/15" : ""}`}
                data-testid="button-kid-filter-weekly"
              >
                {t("kidDashboard.filterWeekly")}
              </Button>
              <Button
                variant={kidTaskFilter === "monthly" ? "default" : "ghost"}
                size="sm"
                onClick={() => setKidTaskFilter("monthly")}
                 className={`lc-kid-filter-button text-xs px-3 ${kidTaskFilter !== "monthly" ? "text-white/80 hover:text-white hover:bg-white/15" : ""}`}
                data-testid="button-kid-filter-monthly"
              >
                {t("kidDashboard.filterMonthly")}
              </Button>
              <Button
                variant={kidTaskFilter === "onetime" ? "default" : "ghost"}
                size="sm"
                onClick={() => setKidTaskFilter("onetime")}
                 className={`lc-kid-filter-button text-xs px-3 ${kidTaskFilter !== "onetime" ? "text-white/80 hover:text-white hover:bg-white/15" : ""}`}
                data-testid="button-kid-filter-onetime"
              >
                <Target className="h-3 w-3 mr-1" />
                {t("kidDashboard.filterOneTime")}
              </Button>
              <Button
                variant={kidTaskFilter === "all" ? "default" : "ghost"}
                size="sm"
                onClick={() => setKidTaskFilter("all")}
                 className={`lc-kid-filter-button text-xs px-3 ${kidTaskFilter !== "all" ? "text-white/80 hover:text-white hover:bg-white/15" : ""}`}
                data-testid="button-kid-filter-all"
              >
                {t("kidDashboard.filterAll")}
              </Button>
            </div>
          </div>

          {/* Pinned important tasks — collapsible, filter-independent */}
          {importantMyTasks.length > 0 && (
            <Collapsible
              open={!collapsedCategories.has("__important__")}
              onOpenChange={() => toggleCategory("__important__")}
              data-testid="section-important-tasks-kid"
              className="mb-4"
            >
              <div>
                <CollapsibleTrigger asChild>
                  <div className="px-4 py-2.5 flex items-center justify-between cursor-pointer transition-colors rounded-xl bg-white/8 border border-white/10 mb-1 hover-elevate">
                    <div className="flex items-center gap-3">
                      <Pin className="h-4 w-4 text-amber-400 fill-amber-400 flex-shrink-0" />
                      <span className="font-bold text-base px-2.5 py-0.5 rounded-md text-amber-300" style={{ fontFamily: "Fredoka, sans-serif", textShadow: "0 1px 3px rgba(0,0,0,0.8)" }}>
                        {t("dashboard.importantTasks", { defaultValue: "Wichtig" })}
                      </span>
                      <Badge variant="secondary" className="rounded-full">{importantMyTasks.length}</Badge>
                    </div>
                    <div className="lc-category-arrow flex-shrink-0">
                      <ChevronDown className={`h-4 w-4 transition-transform ${!collapsedCategories.has("__important__") ? "rotate-180" : ""}`} />
                    </div>
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className={kidDashboardView === "grid" ? "grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2" : "grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2"}>
                    {importantMyTasks.map((task, index) => (
                      <div key={task.id} className="min-w-0">
                        <TaskCard
                          task={task}
                          member={member}
                          onOpenTaskDialog={handleOpenTaskDialog}
                          onCompleteTask={(taskId) => completeTaskMutation.mutate({ taskId })}
                          isCompleting={completeTaskMutation.isPending && completeTaskMutation.variables?.taskId === task.id}
                          compact={kidDashboardView === "grid"}
                        />
                      </div>
                    ))}
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          )}

          {/* Fixed appointments — always directly below Important and filter-independent */}
          {fixedAppointmentTasks.length > 0 && (
            <Collapsible
              open={!collapsedCategories.has("__appointments__")}
              onOpenChange={() => toggleCategory("__appointments__")}
              data-testid="section-appointment-tasks-kid"
              className="mb-4"
            >
              <div>
                <CollapsibleTrigger asChild>
                  <div className="px-4 py-2.5 flex items-center justify-between cursor-pointer transition-colors rounded-xl bg-white/8 border border-white/10 mb-1 hover-elevate">
                    <div className="flex items-center gap-3">
                      <CalendarDays className="h-4 w-4 text-cyan-300 flex-shrink-0" />
                      <span className="font-bold text-base px-2.5 py-0.5 rounded-md text-cyan-200" style={{ fontFamily: "Fredoka, sans-serif", textShadow: "0 1px 3px rgba(0,0,0,0.8)" }}>
                        {t("dashboard.appointmentTasks")}
                      </span>
                      <Badge variant="secondary" className="rounded-full">{fixedAppointmentTasks.length}</Badge>
                    </div>
                    <div className="lc-category-arrow flex-shrink-0">
                      <ChevronDown className={`h-4 w-4 transition-transform ${!collapsedCategories.has("__appointments__") ? "rotate-180" : ""}`} />
                    </div>
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className={kidDashboardView === "grid" ? "grid grid-cols-2 gap-2 mt-2" : "grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-2"}>
                    {nextAppointmentTask && (
                      <div key={nextAppointmentTask.id} className="min-w-0">
                        <TaskCard
                          task={nextAppointmentTask}
                          member={member}
                          onOpenTaskDialog={handleOpenTaskDialog}
                          onCompleteTask={(taskId) => completeTaskMutation.mutate({ taskId })}
                          isCompleting={completeTaskMutation.isPending && completeTaskMutation.variables?.taskId === nextAppointmentTask.id}
                          compact={kidDashboardView === "grid"}
                        />
                      </div>
                    )}
                    <UpcomingAppointments
                      appointments={remainingAppointmentTasks}
                      onAppointmentClick={handleOpenTaskDialog}
                      compact={kidDashboardView === "grid"}
                      members={familyMembers ?? []}
                    />
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          )}

          {filteredKidTasks.length === 0 && fixedAppointmentTasks.length === 0 && importantMyTasks.length === 0 ? (
            <Card className="lc-empty-state p-8 text-center bg-card rounded-2xl">
              <CheckCircle2 className="lc-empty-state-icon h-16 w-16 mx-auto mb-4 text-green-500" />
              {myTasks.length === 0 ? (
                <>
                  <p className="lc-empty-state-title text-lg font-bold text-green-500">{t("kidDashboard.noTasksYet")}</p>
                  <p className="lc-empty-state-description text-sm text-muted-foreground mt-2">{t("kidDashboard.askParentsTasks")}</p>
                </>
              ) : (
                <>
                  <p className="lc-empty-state-title text-lg font-bold text-muted-foreground">{t("kidDashboard.noTasksForFilter")}</p>
                  <Button 
                    variant="outline" 
                    className="mt-4 rounded-full"
                    onClick={() => setKidTaskFilter("all")}
                  >
                    {t("kidDashboard.showAllTasks")}
                  </Button>
                </>
              )}
            </Card>
          ) : (
            <div className="space-y-4">
              {Object.entries(groupedKidTasks).map(([category, categoryTasks]) => (
                <Collapsible
                  key={category}
                  open={!collapsedCategories.has(category)}
                  onOpenChange={() => toggleCategory(category)}
                >
                  <div>
                    <CollapsibleTrigger asChild>
                      <div className="px-4 py-2.5 flex items-center justify-between cursor-pointer transition-colors rounded-xl bg-white/8 border border-white/10 mb-1 hover-elevate">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{getCategoryEmoji(category)}</span>
                          <span className="lc-category-label font-bold text-base bg-muted/80 px-2.5 py-0.5 rounded-md" style={{ fontFamily: "Fredoka, sans-serif" }}>
                            {getCategoryLabel(category)}
                          </span>
                          <Badge variant="secondary" className="rounded-full">
                            {categoryTasks.length}
                          </Badge>
                        </div>
                        <div className="lc-category-arrow flex-shrink-0">
                          <ChevronDown className={`h-4 w-4 transition-transform ${!collapsedCategories.has(category) ? "rotate-180" : ""}`} />
                        </div>
                      </div>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className={kidDashboardView === "grid" ? "grid grid-cols-2 gap-2 mt-2" : "grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-2"}>
                        {categoryTasks.map((task, index) => (
                          <div key={task.id} className="min-w-0">
                            <TaskCard
                              task={task}
                              member={member}
                              onOpenTaskDialog={handleOpenTaskDialog}
                              onCompleteTask={(taskId) => completeTaskMutation.mutate({ taskId })}
                              isCompleting={completeTaskMutation.isPending && completeTaskMutation.variables?.taskId === task.id}
                              compact={kidDashboardView === "grid"}
                            />
                          </div>
                        ))}
                      </div>
                    </CollapsibleContent>
                  </div>
                </Collapsible>
              ))}
            </div>
          )}
        </div>

        {/* Family Goals Section */}
        {fv("community") && showHubSection("goals") && (goalPreview.visible.length > 0 || kidPolls.polls.length > 0 || (kidPolls.hasAccess && kidPolls.isError)) && (
          <div id="section-family-goals" className="lc-kid-goals space-y-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
              <div className={fokusActive ? "fk-section-icon" : "h-24 w-24 flex items-center justify-center flex-shrink-0 -my-2"}>
                {fokusActive ? <FokusGoalIcon className="h-5 w-5" aria-hidden="true" /> : <img src={familyGoalsIcon} alt="" className="h-32 w-32 max-w-none object-contain drop-shadow-sm" />}
              </div>
              <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "Fredoka, sans-serif", textShadow: "0 2px 4px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.6), 0 0 20px rgba(0,0,0,0.4)" }}>
                {t(fokusOn ? "fokus.goalsAndPolls" : "kidDashboard.familyGoals")}
              </h2>
              </div>
              <FamilyGoalsViewAll hasMore={goalPreview.hasMore} />
            </div>

            {member && (
              <FamilyPollsSection key={member.id} member={member} polls={kidPolls.polls} variant="kid" isError={kidPolls.isError} onRetry={() => kidPolls.refetch()} />
            )}
            {goalPreview.visible.length > 0 && (
            <div className={kidDashboardView === "grid" ? "lc-goals-compact-grid" : "space-y-3"} data-testid="kid-family-goals-grid">
            {goalPreview.visible.map((goal) => {
              const progress = calculateProgress(goal);
              const currentPeriod = getCurrentPeriod(goal.contributionPeriod);
              const isCompleted = goal.currentPoints >= goal.targetPoints;
              
              return (
                <div key={goal.id}>
                   <Card className="lc-kid-goal-card p-3.5 sm:p-4 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-2 border-blue-500/30 rounded-2xl">
                    <div className="space-y-2.5">
                      <div className="lc-goal-summary flex items-center gap-3">
                         <div className="lc-kid-goal-icon text-3xl flex-shrink-0">{goal.iconEmoji}</div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-base sm:text-lg font-bold leading-tight mb-0.5" style={{ fontFamily: "Fredoka, sans-serif" }}>
                            {goal.title}
                          </h3>
                          {goal.description && (
                            <p className="text-muted-foreground text-xs mb-1 line-clamp-1">{goal.description}</p>
                          )}
                          {isCompleted && (
                            <Badge variant="default" className="gap-1 mb-1 text-xs">
                              <CheckCircle2 className="h-3 w-3" />
                              {t("kidDashboard.goalAchieved")}
                            </Badge>
                          )}
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <Badge variant="secondary" className="gap-1 text-xs">
                              <Calendar className="h-3 w-3" />
                              {goal.contributionPeriod === "weekly" ? t("kidDashboard.weeklyLabel") : t("kidDashboard.monthlyLabel")}
                            </Badge>
                            <Badge variant="secondary" className="gap-1 text-xs">
                              <Coins className="h-3 w-3" />
                              {goal.contributionAmount} {t("kidDashboard.points")}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="lc-goal-progress-meta flex items-center justify-between mb-1">
                          <span className="text-xs font-medium">{t("kidDashboard.progressLabel")}</span>
                          <span className="text-xs font-bold">
                            {t("kidDashboard.goalProgress", { current: goal.currentPoints, target: goal.targetPoints })}
                          </span>
                        </div>
                         <Progress value={progress} className="lc-kid-goal-progress h-2" />
                      </div>

                      {/* Contributors list - shows who has contributed this period */}
                      {(goal as any).contributions && (goal as any).contributions.length > 0 && (
                        <div className="lc-goal-contributors flex items-center gap-2 pt-0.5">
                          <span className="text-xs text-muted-foreground">{t("familyGoals.contributedThisPeriod")}:</span>
                          <div className="flex -space-x-1.5">
                            {(goal as any).contributions.map((contribution: any) => {
                              const contributorMember = familyMembers.find(m => m.id === contribution.memberId);
                              return (
                                <Avatar 
                                  key={contribution.id} 
                                  className="h-6 w-6 border-2 border-background"
                                  title={contributorMember?.displayName}
                                >
                                  <AvatarFallback 
                                    className="text-white text-[10px] font-bold"
                                    style={{ backgroundColor: contributorMember?.color || "#888" }}
                                  >
                                    {contributorMember?.displayName?.charAt(0).toUpperCase() || "?"}
                                  </AvatarFallback>
                                </Avatar>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="lc-goal-footer flex items-center justify-between gap-2 pt-2.5 border-t">
                        <div className="lc-goal-period text-xs text-muted-foreground">
                          {formatPeriod(currentPeriod, goal.contributionPeriod)}
                        </div>
                        {!isCompleted && member && (
                          (goal as any).contributions?.some((c: any) => c.memberId === member.id) ? (
                            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-green-500/10 border border-green-500/30 text-green-600 dark:text-green-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span className="text-xs font-bold">
                                {t("familyGoals.nextContribution", { date: getNextContributionDate(goal.contributionPeriod) })}
                              </span>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => contributeMutation.mutate(goal.id)}
                              disabled={contributeMutation.isPending || member.totalPoints < goal.contributionAmount}
                              data-testid={`button-contribute-${goal.id}`}
                               className="lc-kid-goal-cta font-bold rounded-xl"
                            >
                              <TrendingUp className="h-3.5 w-3.5 mr-1.5" />
                              {t("kidDashboard.contributePoints", { count: goal.contributionAmount })}
                            </Button>
                          )
                        )}
                      </div>
                    </div>
                  </Card>
                </div>
              );
            })}
            </div>
            )}
          </div>
        )}

        {/* Pinboard Section — mobile only (desktop version is in right column) */}
        {!fokusOn && showHubSection("pinboard") && <div id="pinboard" className="lg:hidden space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-24 w-24 flex items-center justify-center flex-shrink-0 -my-2">
              <img src="/nav-icons/pinboard.png" alt="" className="w-full h-full object-contain drop-shadow-sm" />
            </div>
            <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "Fredoka, sans-serif", textShadow: "0 2px 4px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.6), 0 0 20px rgba(0,0,0,0.4)" }}>
              {t("pinboard.title")}
            </h2>
          </div>
          <Pinboard currentMemberId={member?.id ?? null} />
        </div>}

        {/* Minigames Box - directly below Pinboard, gated by Admin feature flag, Family setting, and non-Fokus */}
        {showMinigames && showHubSection("minigames") && (
          <MinigamesDashboardBox
            memberId={member.id}
            starsFound={member.starsFound ?? 0}
          />
        )}

        {fv("community") && showHubSection("bonuses") && <KidBonusRewards achievements={specialRewards} />}

        {/* Leaderboard Section — mobile only (desktop version is in right column) */}
        {fv("community") && showHubSection("leaderboard") && familyData?.showLeaderboard && (
          <div className={fokusOn ? "space-y-4" : "lg:hidden space-y-4"}>
            <div className="flex items-center gap-3">
              <div className="h-24 w-24 flex items-center justify-center flex-shrink-0 -my-2">
                <img src="/nav-icons/trophy.png" alt="" className="w-full h-full object-contain drop-shadow-sm" />
              </div>
              <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "Fredoka, sans-serif", textShadow: "0 2px 4px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.6), 0 0 20px rgba(0,0,0,0.4)" }}>
                {t("kidDashboard.leaderboard")}
              </h2>
            </div>
            {hasFeature(familyData?.subscriptionTier as SubscriptionTier || "free", "weeklyLeaderboard") && (
              <div className="mb-4">
                <Tabs value={leaderboardPeriod} onValueChange={(value) => setLeaderboardPeriod(value as "week" | "month")}>
                  <TabsList className="lc-kid-leaderboard-tabs grid w-full grid-cols-2" data-testid="tabs-leaderboard-period">
                    <TabsTrigger className="lc-kid-leaderboard-tab" value="week" data-testid="tab-leaderboard-week">{t("dashboard.weekly")}</TabsTrigger>
                    <TabsTrigger className="lc-kid-leaderboard-tab" value="month" data-testid="tab-leaderboard-month">{t("dashboard.monthly")}</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            )}
            <Leaderboard members={familyMembers} period={leaderboardPeriod} weeklyPrize={familyData?.weeklyPrize} monthlyPrize={familyData?.monthlyPrize} />
          </div>
        )}

        </ParentStartContentGate>
      </div>{/* end left column */}

      {/* Right column — sticky (desktop only): pinboard + optional leaderboard */}
      {!fokusOn && (
      <ParentStartContentGate locked={showKidStarter} data-testid="kid-start-sidebar-content" className="hidden lg:flex lg:col-span-1 flex-col gap-4 self-start sticky" style={{ top: 'calc(var(--header-h) + var(--sat, env(safe-area-inset-top)) + 1rem)' }}>
        <Pinboard currentMemberId={member?.id ?? null} />
        <KidBonusRewards achievements={specialRewards} sidebar />
        {familyData?.showLeaderboard && (
          <div className="space-y-4">
            {hasFeature(familyData?.subscriptionTier as SubscriptionTier || "free", "weeklyLeaderboard") && (
              <Tabs value={leaderboardPeriod} onValueChange={(value) => setLeaderboardPeriod(value as "week" | "month")}>
                <TabsList className="lc-kid-leaderboard-tabs grid w-full grid-cols-2">
                  <TabsTrigger className="lc-kid-leaderboard-tab" value="week">{t("dashboard.weekly")}</TabsTrigger>
                  <TabsTrigger className="lc-kid-leaderboard-tab" value="month">{t("dashboard.monthly")}</TabsTrigger>
                </TabsList>
              </Tabs>
            )}
            <Leaderboard members={familyMembers} period={leaderboardPeriod} weeklyPrize={familyData?.weeklyPrize} monthlyPrize={familyData?.monthlyPrize} />
          </div>
        )}
      </ParentStartContentGate>
      )}

      </div>{/* end grid */}
      </div>{/* end container */}
      </div>{/* end paddingTop wrapper */}
    </>
  );

  const renderFokusRow = (task: TaskWithMeta) => (
    <TaskCard
      task={task}
      member={member}
      onOpenTaskDialog={handleOpenTaskDialog}
      onCompleteTask={(taskId) => completeTaskMutation.mutate({ taskId })}
      isCompleting={completeTaskMutation.isPending && completeTaskMutation.variables?.taskId === task.id}
      variant="fokus-row"
    />
  );
  // Grouping uses this member's own completion status only (getKidTaskState).
  const fokusMemberTasks = fokusOn ? tasks.filter(task => task.status !== "archived" && isTaskAssignedToMember(task, member.id) && !isFixedAppointment(task)) : [];
  const fokusStates = new Map(fokusMemberTasks.map(task => [task.id, getKidTaskState(task, member.id)]));
  const fokusOpenTasks = fokusOn
    ? sortKidTasksWithinCategory(filterKidTasksByDateUtil(myTasks.filter(task => !isFixedAppointment(task) && fokusStates.get(task.id)?.isActionable), fokusDayFilter))
        .sort((a, b) => Number(!!(b as any).isImportant) - Number(!!(a as any).isImportant))
    : [];
  const fokusPendingTasks = fokusMemberTasks.filter(task => {
    const st = fokusStates.get(task.id);
    return !!st && !st.isActionable && st.isPending;
  });
  const fokusApprovedTasks = fokusMemberTasks.filter(task => {
    const st = fokusStates.get(task.id);
    return !!st && !st.isActionable && st.isApproved;
  });
  // Full member list: every current assigned task (dated/upcoming included),
  // grouped by this member's own status. Rows keep the card's own guards.
  const fokusGroupedIds = new Set([...fokusPendingTasks, ...fokusApprovedTasks].map(task => task.id));
  const fokusByFilter = (list: TaskWithMeta[]) => list.filter(task => matchesFokusListFilter(task as any, fokusListFilter));
  const fokusListAppointments = sortFixedAppointments(tasks.filter(task =>
    task.status === "active" && isFixedAppointment(task) && isTaskAssignedToMember(task, member.id),
  ));
  // The full list also keeps currently unavailable/fully reserved tasks;
  // only the home preview applies the legacy "myTasks" visibility filter.
  const fokusListOpen = sortKidTasksWithinCategory(fokusMemberTasks.filter(task => !fokusGroupedIds.has(task.id)));
  const fokusListSections: FokusListSection<TaskWithMeta>[] = fokusOn ? [
    { id: "appointments", title: t("fokus.m.sectionAppointments"), tasks: fokusByFilter(fokusListAppointments) },
    { id: "important", title: t("fokus.m.sectionImportant"), tasks: fokusByFilter(fokusListOpen.filter(task => (task as any).isImportant)) },
    { id: "tasks", title: t("fokus.m.sectionTasks"), tasks: fokusByFilter(fokusListOpen.filter(task => !(task as any).isImportant)) },
    { id: "pending", title: t("fokus.m.waiting"), tasks: fokusByFilter(fokusPendingTasks), tone: "pending" },
    { id: "approved", title: t("fokus.m.approved"), tasks: fokusByFilter(fokusApprovedTasks), tone: "approved" },
  ] : [];
  const fokusIntro = fokusView === "day" ? null : (
    <div className="fk-vhead">
      <div className="min-w-0">
        <h2 className="fk-vtitle">{t(fokusView === "tasks" ? "fokus.m.navTasks" : fokusView === "rewards" ? "fokus.m.navRewards" : "fokus.m.navCommunity")}</h2>
        <p className="fk-muted">{t(fokusView === "tasks" ? "fokus.m.tasksIntro" : fokusView === "rewards" ? "fokus.m.rewardsIntro" : "fokus.m.communityIntro")}</p>
      </div>
      <div className="fk-vlinks">
        {fokusView === "tasks" && <Link href="/calendar" className="fk-mbtn fk-mbtn-ghost" data-testid="link-fokus-view-calendar">{t("fokus.m.calendar")}</Link>}
        {fokusView === "rewards" && (<>
          <button type="button" className="fk-mbtn fk-mbtn-primary" onClick={() => setRequestRewardDialogOpen(true)} data-testid="button-fokus-view-request-reward">{t("fokus.m.requestReward")}</button>
          <Link href="/my-rewards" className="fk-mbtn fk-mbtn-ghost" data-testid="link-fokus-view-my-rewards">{t("fokus.m.myRewards")}</Link>
        </>)}
        {fokusView === "community" && (<>
          <Link href="/chat" className="fk-mbtn fk-mbtn-primary" data-testid="link-fokus-view-chat">
            {t("fokus.m.chat")}{unreadChatData && unreadChatData.count > 0 ? ` (${unreadChatData.count})` : ""}
          </Link>
          <Link href="/family-goals" className="fk-mbtn fk-mbtn-ghost" data-testid="link-fokus-view-goals">{t("fokus.goalsAndPolls")}</Link>
        </>)}
      </div>
    </div>
  );
  const fokusBoard = (
    <FokusMemberShell
      memberName={member.displayName}
      memberColor={member.color}
      groupName={familyData?.familyName ?? member.familyName}
      points={currentPoints}
      totalEarned={member.totalEarned ?? 0}
      badges={{ community: !!unreadChatData && unreadChatData.count > 0 }}
      title={fokusView === "tasks" ? t("fokus.tasksRoutines") : undefined}
      profile={<FokusProfileControl member={member} />}
      actions={(<>
        <NotificationBell familyLanguage="en" memberRole={member.role} />
        <ProfileMenu
          member={member}
          isParent={isParent}
          isRealParent={isRealParent}
          familyMemberCount={familyMembers.length}
          onEditProfile={() => { setMemberToEdit(member); setEditMemberDialogOpen(true); }}
          onSwitchMember={() => setSwitchMemberDialogOpen(true)}
        />
      </>)}
    >
      {fokusView === "day" ? (
        <FokusMemberDay
          openTasks={fokusOpenTasks}
          pendingTasks={fokusPendingTasks}
          approvedTasks={fokusApprovedTasks}
          renderRow={renderFokusRow}
          filter={fokusDayFilter}
          onFilterChange={setFokusDayFilter}
          appointments={fixedAppointmentTasks}
          todayKey={getLocalDateKey()}
          pinboard={<Pinboard currentMemberId={member.id} />}
        />
      ) : fokusView === "tasks" ? (
        <FokusTaskList
          title={t("fokus.m.allTasksTitle")}
          intro={t("fokus.m.tasksIntro")}
          testId="fokus-member-task-list"
          sections={fokusListSections}
          renderRow={renderFokusRow}
          filter={fokusListFilter}
          onFilterChange={setFokusListFilter}
          headerActions={<Link href="/calendar" className="fk-mbtn fk-mbtn-ghost" data-testid="link-fokus-view-calendar">{t("fokus.m.calendar")}</Link>}
        />
      ) : (
        <div className="fk-msections" data-testid={`fokus-member-view-${fokusView}`}>
          {fokusIntro}
          {legacyBoard}
        </div>
      )}
    </FokusMemberShell>
  );

  return (
    <div className={`lc-kid-dashboard min-h-dvh${kidHubV2Active ? " lc-kid-v2-page" : ""}${duoV2SplitActive ? " lc-duo-v2-split" : ""}${showKidStarter ? ` lc-kid-start${scrollableStarter ? " lc-web-onboarding" : ""}` : ""}`}>
      {/* Header — same structure as parent dashboard: fixed, in root stacking context */}
      {!fokusOn && (<header
        data-app-header
        className="fixed top-0 left-0 right-0 z-40 w-full bg-background/95"
        style={{
          paddingTop: 'max(calc(var(--sat, env(safe-area-inset-top)) - 6px), 0px)',
          height: 'calc(var(--header-h) + max(calc(var(--sat, env(safe-area-inset-top)) - 6px), 0px))',
          minHeight: 'calc(var(--header-h) + max(calc(var(--sat, env(safe-area-inset-top)) - 6px), 0px))',
          maxHeight: 'calc(var(--header-h) + max(calc(var(--sat, env(safe-area-inset-top)) - 6px), 0px))',
          transform: 'translateZ(0)',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
        }}
      >
        <div className="container mx-auto max-w-7xl h-full flex items-center justify-between gap-4" style={{ paddingLeft: 'max(1rem, env(safe-area-inset-left))', paddingRight: 'max(1rem, env(safe-area-inset-right))' }}>
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (showKidStarter) return;
                setMemberToEdit(member);
                setEditMemberDialogOpen(true);
              }}
              className="flex-shrink-0 rounded-full cursor-pointer hover-elevate"
              aria-label={t("profile.editProfile", "Profil bearbeiten")}
              data-testid="avatar-header-kid"
            >
              <WinnerAvatar memberId={member.id}>
                <Avatar className="h-10 w-10 header-avatar" style={{ borderWidth: "3px", borderStyle: "solid", borderColor: member.color }}>
                  <AvatarImage src={getAvatarUrl(member.activeSkinId, member.avatarUrl, member.useCustomAvatar, member.updatedAt)} />
                  <AvatarFallback style={{ backgroundColor: member.color }} className="text-white">
                    {member.displayName[0]}
                  </AvatarFallback>
                </Avatar>
              </WinnerAvatar>
            </button>
            <div className="min-w-0">
              <div className="text-sm text-muted-foreground truncate hidden sm:block header-secondary-text">{member.familyName}</div>
              <div className="font-semibold truncate header-name-text" data-testid="text-user-name">
                {member.displayName}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            {familyData && (() => {
              const tierLabel = familyData.subscriptionTier === "free"
                ? t("subscription.free")
                : familyData.subscriptionTier === "family"
                ? t("subscription.family")
                : familyData.subscriptionTier === "family_plus"
                ? t("subscription.familyPlus")
                : t("subscription.familyHero");
              const badge = (
                <Badge
                  variant="secondary"
                  className="cursor-pointer hover-elevate"
                  data-testid="badge-current-tier"
                >
                  <Crown className="h-3 w-3 mr-1" />
                  {tierLabel}
                </Badge>
              );
              return <span onClick={openParentalGate} className="cursor-pointer">{badge}</span>;
            })()}
            <NotificationBell familyLanguage="en" memberRole={member.role} />
            <ProfileMenu
              member={member}
              isParent={isParent}
              isRealParent={isRealParent}
              familyMemberCount={familyMembers.length}
              onEditProfile={() => {
                setMemberToEdit(member);
                setEditMemberDialogOpen(true);
              }}
              onSwitchMember={() => setSwitchMemberDialogOpen(true)}
            />
          </div>
        </div>
      </header>)}

      {fokusOn ? fokusBoard : legacyBoard}

      {!fokusOn && (<>
      {/* Navigation Bottom Bar — collapsible on all platforms */}
      <div
        className={`fixed bottom-0 left-0 right-0 z-50 overflow-x-hidden ${fokusState.active ? 'fk-member-quick-actions ' : ''}${chatBarCollapsed ? 'pointer-events-none' : ''}`}
        style={{
          paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom))',
          paddingLeft: 'max(0.5rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.5rem, env(safe-area-inset-right))',
          paddingTop: '0.5rem',
        }}
      >
        <div
          style={{
            transform: chatBarCollapsed ? 'translateX(calc(100% - 40px))' : 'translateX(0)',
            transition: 'transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        >
          <div className={!chatBarCollapsed ? 'sm:max-w-2xl sm:mx-auto' : undefined}>
          <Card className={`lc-collapsible-chatbar ${chatBarCollapsed ? "is-collapsed" : "is-expanded"} p-1 bg-gradient-to-r from-primary/30 via-purple-500/30 to-pink-500/30 border-2 border-primary/30 rounded-3xl shadow-2xl relative`}>
            <div className="flex items-center gap-1 sm:gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setChatBarCollapsed(c => !c)}
                className="lc-collapsible-chatbar-toggle flex-shrink-0 rounded-2xl h-14 w-10 pointer-events-auto"
                data-testid="button-chat-bar-toggle"
                aria-label={chatBarCollapsed ? t("chat.openChat", "Chat öffnen") : t("chat.closeChat", "Chat einklappen")}
              >
                {chatBarCollapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
              </Button>
              <div className="flex-1 min-w-0">
                <Button
                  variant="ghost"
                  size="lg"
                  onClick={() => setRequestRewardDialogOpen(true)}
                  data-testid="button-nav-request-reward"
                  className="h-14 w-full px-3 sm:px-5 rounded-2xl"
                >
                  <Lightbulb className="h-5 w-5 sm:h-6 sm:w-6 mr-1.5 sm:mr-2 text-amber-500 flex-shrink-0" />
                  <span className="font-bold text-xs sm:text-sm leading-tight text-center whitespace-normal">{t("kidDashboard.requestNewReward")}</span>
                </Button>
              </div>
              <div className="flex-1 min-w-0 relative">
                <Button variant="ghost" size="lg" asChild data-testid="button-nav-chat" className="lc-collapsible-chatbar-link h-14 w-full px-3 sm:px-5 rounded-2xl">
                  <Link href="/chat">
                    <MessageCircle className="lc-collapsible-chatbar-icon h-5 w-5 sm:h-6 sm:w-6 mr-1.5 sm:mr-2 text-blue-500 flex-shrink-0" />
                    <span className="font-bold text-xs sm:text-sm leading-tight text-center whitespace-normal">{t("nav.chat")}</span>
                  </Link>
                </Button>
                {!chatBarCollapsed && unreadChatData && unreadChatData.count > 0 && (
                  <span
                    className="absolute -top-1 -right-1 z-50 h-5 w-5 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold"
                    data-testid="badge-unread-chat-count"
                  >
                    {unreadChatData.count}
                  </span>
                )}
              </div>
              <div className="w-10 flex-shrink-0" />
            </div>
            {chatBarCollapsed && unreadChatData && unreadChatData.count > 0 && (
              <span
                className="absolute -top-1 left-1 z-50 h-5 w-5 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold"
                data-testid="badge-unread-chat-count-collapsed"
              >
                {unreadChatData.count}
              </span>
            )}
          </Card>
          </div>
        </div>
      </div>

      </>)}

      {/* Edit Profile Dialog - Available to all members */}
      {member && (
        <EditMemberDialog
          open={editMemberDialogOpen}
          onOpenChange={setEditMemberDialogOpen}
          onSubmit={(memberId, data) => editMemberMutation.mutate({ memberId, data })}
          isSubmitting={editMemberMutation.isPending}
          member={memberToEdit}
          deviceLinkRestricted={memberToEdit?.id === member.id && (member as FamilyMember & { hasActiveDeviceSessions?: boolean }).hasActiveDeviceSessions === true}
        />
      )}

      {/* Switch Member Dialog - Real parents only */}
      {member && isRealParent && (
        <SwitchMemberDialog
          open={switchMemberDialogOpen}
          onOpenChange={setSwitchMemberDialogOpen}
          members={familyMembers}
          currentMember={member}
          familyData={familyData || null}
          onSwitch={(params) => switchMemberMutation.mutate(params)}
          isSubmitting={switchMemberMutation.isPending}
        />
      )}

      {/* Task Completion Dialog with Photo Upload */}
      <TaskCompletionDialog
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        task={selectedTask}
        onComplete={handleTaskComplete}
        isSubmitting={completeTaskMutation.isPending}
      />

      {/* Reward Request Dialog - Children can propose new rewards */}
      {member && (
        <RewardRequestDialog
          open={requestRewardDialogOpen}
          onOpenChange={setRequestRewardDialogOpen}
          onSubmit={(data) => createRewardRequestMutation.mutate(data)}
          isSubmitting={createRewardRequestMutation.isPending}
        />
      )}

      {/* Parental Gate Dialog */}
      <Dialog open={parentalGateOpen} onOpenChange={setParentalGateOpen}>
        <DialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{t("parentalGate.title", "Frage für Erwachsene")}</DialogTitle>
            <DialogDescription>
              {t("parentalGate.description", "Bitte beantworte diese Frage, um fortzufahren.")}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <p className="text-center text-3xl font-bold tracking-wide">
              {parentalGateQ.question} = ?
            </p>
            <Input
              type="number"
              inputMode="numeric"
              value={parentalGateInput}
              onChange={(e) => { setParentalGateInput(e.target.value); setParentalGateError(false); }}
              onKeyDown={(e) => e.key === "Enter" && parentalGateInput && handleParentalGateSubmit()}
              onFocus={(e) => scrollFieldIntoView(e.currentTarget)}
              placeholder={t("parentalGate.placeholder", "Antwort eingeben…")}
              className={parentalGateError ? "border-destructive" : ""}
            />
            {parentalGateError && (
              <p className="text-destructive text-sm text-center">
                {t("parentalGate.wrong", "Falsche Antwort. Versuch es nochmal!")}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setParentalGateOpen(false)}>
              {t("common.cancel", "Abbrechen")}
            </Button>
            <Button onClick={handleParentalGateSubmit} disabled={!parentalGateInput}>
              {t("parentalGate.confirm", "Bestätigen")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ChildStarterCelebration
        member={member}
        selection={kidStarterSelection}
        ready={!kidStarterSuppressed && kidStart.tourReady && !showKidStarter && !kidStart.selecting}
        onClose={() => setKidStarterSelection(null)}
      />
      <GoalCompletedModal
        goal={fokusActive ? null : completedGoal}
        onClose={() => setCompletedGoal(null)}
      />
    </div>
  );
}
