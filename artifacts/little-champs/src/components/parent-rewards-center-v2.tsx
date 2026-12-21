import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Coins,
  Gift,
  Info,
  LogOut,
  Pencil,
  Plus,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { RewardIconDisplay } from "@/lib/reward-icon";
import { getAvatarUrl } from "@/lib/skins";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { canUseSharedRewards } from "@shared/tier-config";
import type { FamilyMember, Reward, RewardRequest } from "@shared/schema";
import { KidDashboardViewToggle } from "@/components/kid-dashboard-layout";
import "@/styles/kid-hub-v2.css";

type SharingParticipant = {
  id: string;
  memberId: string;
  displayName: string;
  avatarUrl: string | null;
  activeSkinId: string | null;
  color: string;
  pointsContributed: number;
};

export type ParentRedemptionItem = {
  id: string;
  rewardId: string;
  memberId: string;
  pointsSpent: number;
  originalPointsSpent: number;
  status: string;
  sharingStatus: "not_shared" | "sharing_active" | "sharing_finalized";
  redeemedAt: string;
  sharingParticipants?: SharingParticipant[];
  reward: {
    id: string;
    title: string;
    description: string | null;
    pointThreshold: number;
    iconEmoji?: string;
  };
  member: {
    id: string;
    displayName: string;
    avatarUrl: string | null;
    activeSkinId: string | null;
    useCustomAvatar?: boolean | null;
    updatedAt?: string | Date | null;
    color: string;
  };
};

export interface ParentRewardsCenterV2Props {
  member: FamilyMember;
  isRealParent: boolean;
  familyMembers: FamilyMember[];
  subscriptionTier?: string;
  trialEndsAt?: string | null;
  activeRewards: Reward[];
  rewardRequests: RewardRequest[];
  dashboardView?: "list" | "grid";
  onChangeDashboardView?: (view: "list" | "grid") => void;
  hideBackButton?: boolean;
  onBack: () => void;
  onCreateReward: () => void;
  onEditReward: (reward: Reward) => void;
  onDeleteReward: (rewardId: string) => void;
  isDeletingReward: boolean;
  onRedeemReward: (rewardId: string) => void;
  isRedeemingReward: boolean;
  onApproveRewardRequest?: (requestId: string) => void;
  onDeclineRewardRequest?: (requestId: string) => void;
  onEditRewardRequest?: (request: RewardRequest) => void;
  isReviewingRequest?: boolean;
}

function formatLocalizedDate(value: string | Date | null | undefined, locale: string): string {
  if (!value) return "";
  try {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat(locale || "de", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  } catch {
    return String(value);
  }
}

export function ParentRewardsCenterV2({
  member,
  isRealParent,
  familyMembers,
  subscriptionTier,
  trialEndsAt,
  activeRewards,
  rewardRequests,
  dashboardView = "list",
  onChangeDashboardView,
  hideBackButton = false,
  onBack,
  onCreateReward,
  onEditReward,
  onDeleteReward,
  isDeletingReward,
  onRedeemReward,
  isRedeemingReward,
  onApproveRewardRequest,
  onDeclineRewardRequest,
  onEditRewardRequest,
  isReviewingRequest = false,
}: ParentRewardsCenterV2Props) {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"manage" | "shop">("manage");
  const [fulfilledOpen, setFulfilledOpen] = useState(false);
  const [expandedDescIds, setExpandedDescIds] = useState<Set<string>>(() => new Set());
  const [selectedCompleted, setSelectedCompleted] = useState<ParentRedemptionItem | null>(null);

  const isOnTrial = !!(trialEndsAt && new Date(trialEndsAt) > new Date());
  const canShare = canUseSharedRewards(subscriptionTier) || isOnTrial;

  const { data: redemptions = [] } = useQuery<ParentRedemptionItem[]>({
    queryKey: ["/api/reward-redemptions"],
    enabled: !!member,
    staleTime: 60 * 1000,
  });

  const invalidateRedemptions = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions"] });
    queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions/pending-count"] });
    queryClient.invalidateQueries({ queryKey: ["/api/rewards/shared"] });
    queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
    queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
    queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
  };

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return await apiRequest("PATCH", `/api/reward-redemptions/${id}`, { status });
    },
    onSuccess: invalidateRedemptions,
    onError: () => {
      toast({
        title: t("rewardsBoard.toastError", "Fehler"),
        description: t("rewardsBoard.toastErrorDesc", "Status konnte nicht aktualisiert werden."),
        variant: "destructive",
      });
    },
  });

  const cancelRedemptionMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("DELETE", `/api/reward-redemptions/${redemptionId}`, {});
    },
    onSuccess: invalidateRedemptions,
    onError: () => {
      toast({
        title: t("rewardsBoard.toastError", "Fehler"),
        description: t("rewardsBoard.toastErrorDesc", "Einlösung konnte nicht abgebrochen werden."),
        variant: "destructive",
      });
    },
  });

  const startSharingMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("POST", `/api/rewards/redemptions/${redemptionId}/share`, {});
    },
    onSuccess: invalidateRedemptions,
  });

  const finalizeSharingMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("POST", `/api/rewards/redemptions/${redemptionId}/finalize`, {});
    },
    onSuccess: invalidateRedemptions,
  });

  const cancelSharingMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("POST", `/api/rewards/redemptions/${redemptionId}/cancel-sharing`, {});
    },
    onSuccess: invalidateRedemptions,
  });

  const leaveSharingMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("POST", `/api/rewards/redemptions/${redemptionId}/leave-sharing`, {});
    },
    onSuccess: invalidateRedemptions,
  });

  const pendingRedemptions = redemptions.filter((r) => r.status !== "completed");
  const completedRedemptions = redemptions.filter((r) => r.status === "completed");
  const pendingRequests = rewardRequests.filter((r) => r.status === "pending");
  const manageCounter = pendingRedemptions.length + pendingRequests.length;

  const toggleDescription = (id: string) => {
    setExpandedDescIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderStatusBadge = (status: string) => {
    if (status === "approved") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/85 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
          <Sparkles className="h-3 w-3" />
          {t("rewardsBoard.statusApproved", "Genehmigt")}
        </span>
      );
    }
    if (status === "pending") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/85 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
          <Clock className="h-3 w-3" />
          {t("rewardsBoard.statusPending", "Ausstehend")}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/85 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
        <CheckCircle2 className="h-3 w-3" />
        {t("rewardsBoard.completed", "Erfüllt")}
      </span>
    );
  };

  const isGrid = dashboardView === "grid";

  return (
    <div
      className="lc-v2-root mx-auto w-full max-w-2xl pb-6"
      data-testid="parent-rewards-center-v2"
    >
      {/* 1. Compact Back-to-Dashboard pill + top-right Raster/Liste toggle (mirrors Kid Dashboard V2) */}
      {(!hideBackButton || onChangeDashboardView) && (
      <div className={`flex items-center gap-3 ${hideBackButton ? "justify-end" : "justify-between"}`}>
        {!hideBackButton && (
          <button
            type="button"
            onClick={onBack}
            data-testid="button-parent-rewards-v2-back"
            className="lc-back-pill cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>{t("common.back", "Zurück")}</span>
          </button>
        )}
        {onChangeDashboardView && (
          <div className="shrink-0">
            <KidDashboardViewToggle
              view={dashboardView}
              onChange={onChangeDashboardView}
              gridLabel={t("kidDashboard.gridView", "Raster")}
              listLabel={t("kidDashboard.listView", "Liste")}
            />
          </div>
        )}
      </div>
      )}

      {/* 2. Shop Graphic beside Title "Belohnungen" */}
      <div
        className="flex items-center justify-center gap-3 py-0.5"
        data-testid="parent-rewards-v2-title-row"
      >
        <img
          src="/nav-icons/shop.png"
          alt=""
          className="h-14 w-14 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)] shrink-0"
        />
        <h1
          className="lc-v2-hero-name text-[28px] font-bold leading-none"
          style={{ fontFamily: "Fredoka, sans-serif" }}
        >
          {t("kidDashboard.rewards", "Belohnungen")}
        </h1>
      </div>

      {/* 3. Centered Golden "+ Belohnung" Pill Button (directly below heading, visible in BOTH tabs) */}
      <div className="flex justify-center pt-0.5">
        <button
          type="button"
          onClick={onCreateReward}
          data-testid="button-parent-rewards-v2-add"
          className="lc-v2-gold-cta inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full px-6 py-2 text-[15px] font-bold cursor-pointer"
          style={{ fontFamily: "Fredoka, sans-serif" }}
        >
          <Plus className="h-4 w-4 stroke-[2.75] text-white" />
          <span className="lc-v2-text-shadow">{t("dashboard.addReward", "Belohnung")}</span>
        </button>
      </div>

      {/* 4. Horizontal 2-Tab Switcher: Verwalten (left, default) | Shop (right) */}
      <div
        role="tablist"
        aria-label={t("kidDashboard.rewards", "Belohnungen")}
        className="lc-v2-tab-shell grid grid-cols-2 gap-1.5 rounded-full p-1"
        data-testid="parent-rewards-v2-tabs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "manage"}
          onClick={() => setActiveTab("manage")}
          data-testid="tab-parent-rewards-v2-manage"
          className={`flex min-h-[42px] items-center justify-center gap-2 rounded-full px-3 py-2 text-[14px] font-bold transition-all cursor-pointer ${
            activeTab === "manage" ? "lc-v2-tab-active" : "lc-v2-tab-inactive"
          }`}
          style={{ fontFamily: "Fredoka, sans-serif" }}
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0" />
          <span className="truncate">{t("parentRewardsV2.manage", "Verwalten")}</span>
          {manageCounter > 0 && (
            <span
              data-testid="badge-parent-rewards-v2-manage-count"
              className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-extrabold text-white shadow"
            >
              {manageCounter}
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "shop"}
          onClick={() => setActiveTab("shop")}
          data-testid="tab-parent-rewards-v2-shop"
          className={`flex min-h-[42px] items-center justify-center gap-2 rounded-full px-3 py-2 text-[14px] font-bold transition-all cursor-pointer ${
            activeTab === "shop" ? "lc-v2-tab-active" : "lc-v2-tab-inactive"
          }`}
          style={{ fontFamily: "Fredoka, sans-serif" }}
        >
          <ShoppingBag className="h-4 w-4 shrink-0" />
          <span className="truncate">{t("parentRewardsV2.shop", "Shop")}</span>
        </button>
      </div>

      {/* 5. Tab Content */}
      {activeTab === "manage" ? (
        <div className="space-y-3" data-testid="panel-parent-rewards-v2-manage">
          {/* Pending Reward Requests (if any) */}
          {pendingRequests.length > 0 && (
            <div className="space-y-2.5">
              {pendingRequests.map((req) => {
                const requester = familyMembers.find((m) => m.id === req.requestedBy);
                return (
                  <div
                    key={req.id}
                    data-testid={`card-v2-reward-request-${req.id}`}
                    className="lc-v2-dark-card rounded-2xl p-3.5 text-white space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-[15px] leading-tight truncate">
                          {req.title}
                        </div>
                        <div className="text-xs text-white/75 mt-0.5">
                          {requester?.displayName || t("common.unknown")} ·{" "}
                          {formatLocalizedDate(req.createdAt, i18n.language)}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/85 px-2.5 py-0.5 text-[11px] font-bold text-white shrink-0">
                        <Clock className="h-3 w-3" />
                        {t("rewards.requested", "Angefordert")}
                      </span>
                    </div>
                    {req.description && (
                      <p className="text-xs text-white/80 leading-relaxed">{req.description}</p>
                    )}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-xs font-semibold">
                        <Sparkles className="h-3 w-3 text-amber-300" />
                        {req.pointThreshold} {t("dashboard.pointsLabel", "Punkte")}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {onApproveRewardRequest && (
                        <button
                          type="button"
                          disabled={isReviewingRequest}
                          onClick={() => onApproveRewardRequest(req.id)}
                          data-testid={`button-v2-approve-request-${req.id}`}
                          className="lc-v2-reward-cta-ready inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {t("rewards.approve", "Genehmigen")}
                        </button>
                      )}
                      {onDeclineRewardRequest && (
                        <button
                          type="button"
                          disabled={isReviewingRequest}
                          onClick={() => onDeclineRewardRequest(req.id)}
                          data-testid={`button-v2-decline-request-${req.id}`}
                          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-red-400/50 bg-slate-950/40 px-3 py-1.5 text-xs font-bold text-red-300 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          {t("dashboard.decline", "Ablehnen")}
                        </button>
                      )}
                      {onEditRewardRequest && (
                        <button
                          type="button"
                          onClick={() => onEditRewardRequest(req)}
                          className="col-span-2 inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          {t("common.edit", "Bearbeiten")}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Active / Pending Redemptions */}
          {pendingRedemptions.length === 0 && pendingRequests.length === 0 ? (
            <div
              className="lc-v2-dark-card rounded-2xl p-6 text-center text-white"
              data-testid="empty-parent-rewards-v2-manage"
            >
              <Gift className="mx-auto mb-2 h-10 w-10 text-cyan-300/80" />
              <div className="font-bold text-base">
                {t("parentRewardsV2.noPendingRedemptions", "Aktuell keine offenen Einlösungen")}
              </div>
              <p className="mt-1 text-xs text-white/75">
                {t(
                  "parentRewardsV2.noPendingRedemptionsDesc",
                  "Sobald ein Familienmitglied eine Belohnung einlöst, erscheint sie hier.",
                )}
              </p>
            </div>
          ) : (
            <div
              className={isGrid ? "grid grid-cols-2 gap-2.5" : "grid grid-cols-1 gap-3"}
              data-testid="list-parent-rewards-v2-manage"
              data-layout={dashboardView}
            >
              {pendingRedemptions.map((redemption) => {
                const desc = redemption.reward.description?.trim() || "";
                const isLongDesc = desc.length > 90;
                const isExpanded = expandedDescIds.has(redemption.id);

                return (
                  <div
                    key={redemption.id}
                    data-testid={`card-v2-redemption-${redemption.id}`}
                    className={`lc-v2-dark-card rounded-2xl text-white flex flex-col ${isGrid ? "p-2.5 gap-2" : "p-3.5 gap-3"}`}
                  >
                    <div className={isGrid ? "flex flex-col items-center gap-1.5 text-center" : "flex items-start gap-3"}>
                      <Avatar
                        className={`${isGrid ? "h-11 w-11" : "h-14 w-14"} shrink-0 border-2 shadow-md`}
                        style={{ borderColor: redemption.member.color }}
                      >
                        <AvatarImage
                          src={getAvatarUrl(
                            redemption.member.activeSkinId,
                            redemption.member.avatarUrl,
                            redemption.member.useCustomAvatar ?? undefined,
                            redemption.member.updatedAt ?? undefined,
                          )}
                        />
                        <AvatarFallback
                          className={`text-white font-bold ${isGrid ? "text-sm" : "text-lg"}`}
                          style={{ backgroundColor: redemption.member.color }}
                        >
                          {redemption.member.displayName[0]}
                        </AvatarFallback>
                      </Avatar>

                      <div className={`min-w-0 flex-1 space-y-1 ${isGrid ? "w-full" : ""}`}>
                        <div className={isGrid ? "flex flex-col items-center gap-1" : "flex items-start justify-between gap-2"}>
                          <h3 className={`font-bold leading-snug break-words ${isGrid ? "text-[13px] line-clamp-2" : "text-[16px]"}`}>
                            {redemption.reward.title}
                          </h3>
                          <div className="shrink-0">{renderStatusBadge(redemption.status)}</div>
                        </div>

                        <div className={`text-white/80 ${isGrid ? "text-[11px] truncate" : "text-xs"}`}>
                          {redemption.member.displayName}
                          {!isGrid && <> · {formatLocalizedDate(redemption.redeemedAt, i18n.language)}</>}
                        </div>

                        <div className={`flex items-center gap-1.5 flex-wrap pt-0.5 ${isGrid ? "justify-center" : ""}`}>
                          <span className={`inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 font-semibold ${isGrid ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs"}`}>
                            <Sparkles className="h-3 w-3 text-amber-300" />
                            {t("rewardsBoard.pointsSpent", {
                              count: redemption.pointsSpent,
                              defaultValue: `${redemption.pointsSpent} Punkte`,
                            })}
                          </span>
                          {redemption.sharingStatus === "sharing_active" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/35 border border-indigo-300/40 px-2 py-0.5 text-[11px] font-semibold text-indigo-100">
                              <Users className="h-3 w-3" />
                              {t("rewardsBoard.beingShared", "Wird geteilt")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {desc && !isGrid && (
                      <div className="text-xs text-white/80 leading-relaxed">
                        <span>{isLongDesc && !isExpanded ? `${desc.slice(0, 90)}…` : desc}</span>
                        {isLongDesc && (
                          <button
                            type="button"
                            onClick={() => toggleDescription(redemption.id)}
                            className="ml-1.5 font-semibold text-cyan-300 underline cursor-pointer"
                          >
                            {isExpanded
                              ? t("common.showLess", "Weniger anzeigen")
                              : t("common.showMore", "Mehr anzeigen")}
                          </button>
                        )}
                      </div>
                    )}

                    {redemption.sharingParticipants && redemption.sharingParticipants.length > 0 && (
                      <div className="flex items-center gap-2 flex-wrap rounded-xl bg-white/5 px-2.5 py-1.5 text-xs text-white/85">
                        <Users className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                        <span>{t("rewardsBoard.sharedWith", "Geteilt mit")}:</span>
                        {redemption.sharingParticipants.map((p) => (
                          <span key={p.id} className="font-semibold text-white">
                            {p.displayName}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Own active sharing controls */}
                    {redemption.memberId === member.id &&
                      redemption.sharingStatus === "sharing_active" && (
                        <div className="flex flex-wrap gap-2">
                          {redemption.sharingParticipants &&
                            redemption.sharingParticipants.length > 0 && (
                              <button
                                type="button"
                                disabled={finalizeSharingMutation.isPending}
                                onClick={() => finalizeSharingMutation.mutate(redemption.id)}
                                className="lc-v2-reward-cta-ready inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {t("rewardsBoard.finalizeSharing", "Teilen abschließen")}
                              </button>
                            )}
                          <button
                            type="button"
                            disabled={cancelSharingMutation.isPending}
                            onClick={() => cancelSharingMutation.mutate(redemption.id)}
                            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                            {t("kidDashboard.cancelSharing", "Teilen abbrechen")}
                          </button>
                        </div>
                      )}

                    {/* Offer to share for own non-shared redemptions */}
                    {redemption.memberId === member.id &&
                      redemption.sharingStatus === "not_shared" &&
                      canShare && (
                        <button
                          type="button"
                          disabled={startSharingMutation.isPending}
                          onClick={() => startSharingMutation.mutate(redemption.id)}
                          className="inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 cursor-pointer"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          {t("rewardsBoard.offerToShare", "Zum Teilen anbieten")}
                        </button>
                      )}

                    {/* Parent participant leave sharing */}
                    {redemption.memberId !== member.id &&
                      redemption.sharingStatus === "sharing_active" &&
                      redemption.sharingParticipants?.some((p) => p.memberId === member.id) && (
                        <button
                          type="button"
                          disabled={leaveSharingMutation.isPending}
                          onClick={() => leaveSharingMutation.mutate(redemption.id)}
                          className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-full border border-red-400/50 bg-slate-950/40 px-3 py-1.5 text-xs font-bold text-red-300 cursor-pointer"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          {t("kidDashboard.leaveSharing", "Teilen verlassen")}
                        </button>
                      )}

                    {/* Primary Parent Actions: Mark Fulfilled + Cancel */}
                    <div className={isGrid ? "mt-auto flex flex-col gap-1.5 pt-0.5" : "grid grid-cols-2 gap-2 pt-0.5"}>
                      {redemption.sharingStatus !== "sharing_active" ? (
                        <button
                          type="button"
                          disabled={updateStatusMutation.isPending}
                          onClick={() =>
                            updateStatusMutation.mutate({
                              id: redemption.id,
                              status: "completed",
                            })
                          }
                          data-testid={`button-v2-complete-${redemption.id}`}
                          className={`lc-v2-reward-cta-ready inline-flex items-center justify-center gap-1.5 rounded-full font-bold cursor-pointer ${
                            isGrid ? "min-h-[34px] px-2.5 py-1.5 text-[11px]" : "min-h-[40px] px-3 py-2 text-[13px]"
                          }`}
                        >
                          <span className="truncate">
                            {t("rewardsBoard.markFulfilled", "Als erfüllt markieren")}
                          </span>
                        </button>
                      ) : !isGrid ? (
                        <div />
                      ) : null}

                      <button
                        type="button"
                        disabled={cancelRedemptionMutation.isPending}
                        onClick={() => cancelRedemptionMutation.mutate(redemption.id)}
                        data-testid={`button-v2-cancel-${redemption.id}`}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-red-400/45 bg-slate-950/45 font-bold text-red-300 cursor-pointer ${
                          isGrid ? "min-h-[34px] px-2.5 py-1.5 text-[11px]" : "min-h-[40px] px-3 py-2 text-[13px]"
                        }`}
                      >
                        <X className={`${isGrid ? "h-3.5 w-3.5" : "h-4 w-4"} shrink-0`} />
                        <span className="truncate">
                          {t("rewardsBoard.cancelRedemption", "Abbrechen")}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 6. Collapsible "Erfüllt (N)" horizontal bar — collapsed by default */}
          {completedRedemptions.length > 0 && (
            <div className="space-y-2.5 pt-1" data-testid="section-parent-rewards-v2-fulfilled">
              <button
                type="button"
                aria-expanded={fulfilledOpen}
                onClick={() => setFulfilledOpen((open) => !open)}
                data-testid="button-parent-rewards-v2-fulfilled-toggle"
                className="lc-v2-fulfilled-bar flex w-full min-h-[52px] items-center justify-between gap-3 rounded-2xl px-4 py-3 text-white cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  <span
                    className="font-bold text-[15px] truncate"
                    style={{ fontFamily: "Fredoka, sans-serif" }}
                  >
                    {t("rewardsBoard.completed", "Erfüllt")} ({completedRedemptions.length})
                  </span>
                </div>
                {fulfilledOpen ? (
                  <ChevronDown className="h-5 w-5 text-white/80 shrink-0" />
                ) : (
                  <ChevronRight className="h-5 w-5 text-white/80 shrink-0" />
                )}
              </button>

              {fulfilledOpen && (
                <div
                  className="grid grid-cols-2 sm:grid-cols-3 gap-2"
                  data-testid="list-parent-rewards-v2-fulfilled"
                >
                  {completedRedemptions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedCompleted(item)}
                      data-testid={`card-v2-fulfilled-${item.id}`}
                      className="lc-v2-dark-card relative flex flex-col items-center gap-1.5 rounded-xl p-3 text-center text-white cursor-pointer"
                    >
                      <Info className="absolute top-2 right-2 h-3.5 w-3.5 text-white/60" />
                      <Avatar
                        className="h-10 w-10 border-2"
                        style={{ borderColor: item.member.color }}
                      >
                        <AvatarImage
                          src={getAvatarUrl(
                            item.member.activeSkinId,
                            item.member.avatarUrl,
                            item.member.useCustomAvatar ?? undefined,
                            item.member.updatedAt ?? undefined,
                          )}
                        />
                        <AvatarFallback
                          className="text-white font-bold text-xs"
                          style={{ backgroundColor: item.member.color }}
                        >
                          {item.member.displayName[0]}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-bold text-xs leading-tight line-clamp-2">
                        {item.reward.title}
                      </span>
                      <span className="text-[11px] text-white/75">
                        {item.member.displayName} · {formatLocalizedDate(item.redeemedAt, i18n.language)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Tab "Shop": Personal Reward Shop + Parent Edit/Delete */
        <div className="space-y-3" data-testid="panel-parent-rewards-v2-shop">
          {/* Compact Available Points Bar */}
          <div
            className="lc-v2-dark-card flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-white"
            data-testid="parent-rewards-v2-points-bar"
          >
            <Coins className="h-5 w-5 text-amber-300 shrink-0" />
            <span className="font-bold text-sm tabular-nums">
              {t("parentRewardsV2.availablePoints", {
                count: member.totalPoints,
                defaultValue: `${member.totalPoints.toLocaleString()} Punkte verfügbar`,
              })}
            </span>
          </div>

          {activeRewards.length === 0 ? (
            <div className="lc-v2-dark-card rounded-2xl p-6 text-center text-white">
              <Gift className="mx-auto mb-2 h-10 w-10 text-amber-300/80" />
              <div className="font-bold text-base">
                {t("dashboard.noRewardsAvailable", "Keine Belohnungen verfügbar")}
              </div>
            </div>
          ) : (
            <div
              className={isGrid ? "grid grid-cols-2 gap-2.5" : "grid grid-cols-1 gap-3"}
              data-testid="list-parent-rewards-v2-shop"
              data-layout={dashboardView}
            >
              {activeRewards.map((reward) => {
                const isReady = member.totalPoints >= reward.pointThreshold;
                const remaining = Math.max(reward.pointThreshold - member.totalPoints, 0);
                const progressPct =
                  reward.pointThreshold > 0
                    ? Math.min((member.totalPoints / reward.pointThreshold) * 100, 100)
                    : 100;

                return (
                  <div
                    key={reward.id}
                    data-reward-visual-state={isReady ? "ready" : "locked"}
                    data-testid={`card-v2-shop-reward-${reward.id}`}
                    className={`lc-v2-dark-card relative rounded-2xl text-white flex flex-col ${isGrid ? "p-2.5" : "p-3.5"}`}
                  >
                    {isRealParent && (
                      <div className={`absolute flex items-center gap-0.5 ${isGrid ? "top-1.5 right-1.5" : "top-2.5 right-2.5 gap-1"}`}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={`${isGrid ? "h-7 w-7" : "h-8 w-8"} rounded-full text-white/80 hover:bg-white/15 hover:text-white`}
                          onClick={() => onEditReward(reward)}
                          aria-label={t("rewards.editReward", "Belohnung bearbeiten")}
                          data-testid={`button-v2-edit-reward-${reward.id}`}
                        >
                          <Pencil className={isGrid ? "h-3.5 w-3.5" : "h-4 w-4"} />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={`${isGrid ? "h-7 w-7" : "h-8 w-8"} rounded-full text-red-300 hover:bg-red-500/20 hover:text-red-200`}
                          onClick={() => onDeleteReward(reward.id)}
                          disabled={isDeletingReward}
                          aria-label={t("common.delete", "Löschen")}
                          data-testid={`button-v2-delete-reward-${reward.id}`}
                        >
                          <Trash2 className={isGrid ? "h-3.5 w-3.5" : "h-4 w-4"} />
                        </Button>
                      </div>
                    )}

                    <div className={isGrid ? `flex flex-col items-center gap-2 text-center ${isRealParent ? "pt-5" : "pt-1"}` : "flex items-start gap-3"}>
                      <div className={`flex shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-slate-950/45 ${isGrid ? "h-12 w-12 p-1.5" : "h-16 w-16 p-2"}`}>
                        <RewardIconDisplay
                          icon={reward.iconEmoji}
                          imgClassName="w-full h-full object-contain drop-shadow-sm"
                          textClassName={isGrid ? "text-2xl leading-none" : "text-4xl leading-none"}
                        />
                      </div>

                      <div className={`min-w-0 flex-1 ${isGrid ? "w-full space-y-1.5" : `space-y-2 ${isRealParent ? "pr-16" : ""}`}`}>
                        <h3 className={`font-bold leading-snug break-words ${isGrid ? "text-[13px] line-clamp-2" : "text-[16px]"}`}>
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
                        >
                          {reward.pointThreshold} {t("dashboard.pointsLabel", "Punkte")}
                        </Badge>
                      </div>
                    </div>

                    <div className={`mt-auto ${isGrid ? "pt-2.5 space-y-2" : "mt-3 space-y-2.5"}`}>
                      <Progress
                        value={progressPct}
                        className={`${isGrid ? "h-1.5" : "h-2"} bg-white/15 [&>div]:bg-gradient-to-r ${
                          isReady
                            ? "[&>div]:from-emerald-400 [&>div]:to-green-500"
                            : "[&>div]:from-cyan-400 [&>div]:to-sky-400"
                        }`}
                      />

                      <button
                        type="button"
                        disabled={!isReady || isRedeemingReward}
                        onClick={() => onRedeemReward(reward.id)}
                        data-testid={`button-v2-redeem-${reward.id}`}
                        className={`flex w-full items-center justify-center rounded-full font-bold transition-transform ${
                          isGrid ? "min-h-[34px] px-2.5 py-1 text-[11px] leading-tight" : "min-h-[38px] px-4 py-1.5 text-[13px]"
                        } ${
                          isReady
                            ? "lc-v2-shop-cta-ready cursor-pointer active:scale-[0.98]"
                            : "lc-v2-reward-cta-locked cursor-not-allowed"
                        }`}
                      >
                        {isRedeemingReward
                          ? t("dashboard.redeeming", "Wird eingelöst...")
                          : isReady
                            ? t("dashboard.redeemNow", "Jetzt holen!")
                            : t("dashboard.needMorePoints", {
                                count: remaining,
                                defaultValue: `Noch ${remaining} Punkte`,
                              })}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Completed Redemption Details Dialog */}
      <Dialog
        open={!!selectedCompleted}
        onOpenChange={(open) => {
          if (!open) setSelectedCompleted(null);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Fredoka, sans-serif" }}>
              {selectedCompleted?.reward.title}
            </DialogTitle>
          </DialogHeader>
          {selectedCompleted && (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <Avatar
                  className="h-11 w-11 border-2"
                  style={{ borderColor: selectedCompleted.member.color }}
                >
                  <AvatarImage
                    src={getAvatarUrl(
                      selectedCompleted.member.activeSkinId,
                      selectedCompleted.member.avatarUrl,
                      selectedCompleted.member.useCustomAvatar ?? undefined,
                      selectedCompleted.member.updatedAt ?? undefined,
                    )}
                  />
                  <AvatarFallback
                    className="text-white font-bold"
                    style={{ backgroundColor: selectedCompleted.member.color }}
                  >
                    {selectedCompleted.member.displayName[0]}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-bold">{selectedCompleted.member.displayName}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatLocalizedDate(selectedCompleted.redeemedAt, i18n.language)}
                  </div>
                </div>
              </div>
              {selectedCompleted.reward.description && (
                <p className="text-muted-foreground leading-relaxed">
                  {selectedCompleted.reward.description}
                </p>
              )}
              <div className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2">
                <span className="text-muted-foreground">{t("dashboard.pointsLabel", "Punkte")}</span>
                <span className="font-bold">{selectedCompleted.pointsSpent}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
