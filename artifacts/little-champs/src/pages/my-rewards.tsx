import { useEffect, useRef, useState } from "react";
import { markTreasureRedemptionsSeen } from "@/lib/treasure-seen";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Check,
  CheckCircle2,
  ArrowLeft,
  Home,
  Clock,
  Coins,
  Users,
  Share2,
  X,
  Gift,
  Sparkles,
  LogOut,
  Info,
} from "lucide-react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import type { User, FamilyMember, RewardRedemption } from "@shared/schema";
import { canUseSharedRewards } from "@shared/tier-config";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { getAvatarUrl } from "@/lib/skins";
import { RewardIconDisplay } from "@/lib/reward-icon";
import confetti from "canvas-confetti";
import { LegacyChrome } from "@/components/fokus/fokus-embed";

// Extended RewardRedemption type with sharing details
type SharingParticipant = {
  id: string;
  memberId: string;
  displayName: string;
  avatarUrl: string | null;
  activeSkinId: string | null;
  color: string;
  pointsContributed: number;
};

type RedemptionWithDetails = RewardRedemption & {
  rewardTitle?: string;
  rewardIconEmoji?: string;
  sharingStatus: "not_shared" | "sharing_active" | "sharing_finalized";
  originalPointsSpent: number;
  sharingParticipants?: SharingParticipant[];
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

export default function MyRewards() {
  const { t } = useTranslation();
  const { toast } = useToast();

  const { data: authUser } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    staleTime: 5 * 60 * 1000,
  });

  const { data: member } = useQuery<FamilyMember>({
    queryKey: ["/api/family-members/current"],
    enabled: !!authUser,
    staleTime: 5 * 60 * 1000,
  });

  const { data: realMember } = useQuery<FamilyMember>({
    queryKey: ["/api/family-members/real"],
    enabled: !!authUser,
    staleTime: 5 * 60 * 1000,
  });

  const { data: redemptions = [] } = useQuery<(RewardRedemption & { rewardTitle?: string })[]>({
    queryKey: ["/api/reward-redemptions"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  const { data: familyMembers = [] } = useQuery<FamilyMember[]>({
    queryKey: ["/api/family-members"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  const { data: sharedRewards = [] } = useQuery<SharedReward[]>({
    queryKey: ["/api/rewards/shared"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });

  const { data: familyData } = useQuery<{ subscriptionTier: string }>({
    queryKey: ["/api/families/current"],
    enabled: !!member,
    staleTime: 5 * 60 * 1000,
  });
  const canUseSharedRewardsFeature = canUseSharedRewards(familyData?.subscriptionTier);

  // Mutations for reward sharing
  const startSharingMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("POST", `/api/rewards/redemptions/${redemptionId}/share`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rewards/shared"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
    },
    onError: (error: any) => {
      toast({
        title: t("myRewards.error"),
        description: error.message || t("myRewards.sharingError"),
        variant: "destructive",
      });
    },
  });

  const joinSharingMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("POST", `/api/rewards/redemptions/${redemptionId}/join`, {});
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
        title: t("myRewards.error"),
        description: error.message || t("myRewards.joinError"),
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
        title: t("myRewards.error"),
        description: error.message || t("myRewards.leaveError"),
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
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    },
    onError: (error: any) => {
      toast({
        title: t("myRewards.error"),
        description: error.message || t("myRewards.finalizeError"),
        variant: "destructive",
      });
    },
  });

  const cancelSharingMutation = useMutation({
    mutationFn: async (redemptionId: string) => {
      return await apiRequest("POST", `/api/rewards/redemptions/${redemptionId}/cancel-sharing`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rewards/shared"] });
    },
    onError: (error: any) => {
      toast({
        title: t("myRewards.error"),
        description: error.message || t("myRewards.cancelError"),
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

  // Filter and sort redemptions by newest first
  const myRedemptions = member 
    ? redemptions
        .filter(r => r.memberId === member.id)
        .sort((a, b) => {
          const dateA = a.redeemedAt ? new Date(a.redeemedAt).getTime() : 0;
          const dateB = b.redeemedAt ? new Date(b.redeemedAt).getTime() : 0;
          return dateB - dateA;
        })
    : [];

  // Shared rewards from other family members (not initiated by me)
  const othersSharedRewards = member
    ? sharedRewards.filter(sr => sr.memberId !== member.id)
    : [];
  // Split: ones I've already joined (from /api/rewards/shared, sharing_active) vs ones I can still join
  const joinedFromShared = othersSharedRewards.filter(sr =>
    sr.participants.some((p: { memberId: string }) => p.memberId === member?.id)
  );
  const joinableShared = othersSharedRewards.filter(sr =>
    !sr.participants.some((p: { memberId: string }) => p.memberId === member?.id)
  );
  // Also include joined rewards from /api/reward-redemptions (covers sharing_finalized and any
  // that /api/rewards/shared might not return because they're already finalized)
  const joinedFromSharedIds = new Set(joinedFromShared.map((s: any) => String(s.id)));
  const joinedFromRedemptions = member
    ? (redemptions as any[])
        .filter(r =>
          r.memberId !== member.id &&
          !joinedFromSharedIds.has(String(r.id)) &&
          Array.isArray(r.sharingParticipants) &&
          r.sharingParticipants.some((p: any) => p.memberId === member.id)
        )
        .map((r: any) => {
          const initiator = familyMembers.find((m: any) => m.id === r.memberId) ?? null;
          return {
            ...r,
            reward: { id: r.rewardId, title: r.rewardTitle ?? "", description: null, pointThreshold: 0 },
            member: initiator,
            participants: (r.sharingParticipants || []).map((p: any) => ({
              id: p.id,
              memberId: p.memberId,
              pointsContributed: p.pointsContributed,
              joinedAt: "",
              member: {
                id: p.memberId,
                displayName: p.displayName,
                avatarUrl: p.avatarUrl,
                activeSkinId: p.activeSkinId,
                color: p.color,
              },
            })),
          };
        })
    : [];

  // Mark current member's purchased/joined rewards as seen when opening Schatztruhe
  useEffect(() => {
    if (!member) return;
    const seenIds = [
      ...myRedemptions.map(r => r.id),
      ...joinedFromShared.map((r: any) => r.id),
      ...joinedFromRedemptions.map((r: any) => r.id),
    ];
    markTreasureRedemptionsSeen(member.id, seenIds);
  }, [member?.id, myRedemptions.length, joinedFromShared.length, joinedFromRedemptions.length]);
  const joinedShared: any[] = [...joinedFromShared, ...joinedFromRedemptions]
    .filter((item, idx, arr) => arr.findIndex(x => String(x.id) === String(item.id)) === idx)
    .sort((a, b) => {
      const da = a.redeemedAt ? new Date(a.redeemedAt).getTime() : 0;
      const db = b.redeemedAt ? new Date(b.redeemedAt).getTime() : 0;
      return db - da;
    });
  const joinedSharedIds = new Set(joinedShared.map((s: any) => String(s.id)));

  const [selectedCompletedReward, setSelectedCompletedReward] = useState<any | null>(null);

  // Combined chronological list: own acquired + joined shared, newest first
  const allAcquiredRewards: any[] = [
    ...myRedemptions
      .filter(r => !joinedSharedIds.has(String(r.id)))
      .map(r => ({ ...r, _cardType: 'own' as const })),
    ...joinedShared.map(r => ({ ...r, _cardType: 'joined' as const })),
  ].sort((a, b) => {
    const da = a.redeemedAt ? new Date(a.redeemedAt).getTime() : 0;
    const db = b.redeemedAt ? new Date(b.redeemedAt).getTime() : 0;
    return db - da;
  });
  const activeAcquiredRewards = allAcquiredRewards.filter(r => r.status !== "completed");
  const completedAcquiredRewards = allAcquiredRewards.filter(r => r.status === "completed");

  // Gold sparkle confetti on enter — fires once when rewards are loaded
  const confettiFiredRef = useRef(false);
  useEffect(() => {
    if (confettiFiredRef.current || myRedemptions.length === 0) return;
    confettiFiredRef.current = true;
    const timer = setTimeout(() => {
      confetti({
        particleCount: 60,
        spread: 80,
        origin: { y: 0.25 },
        colors: ["#FFD700", "#FFC107", "#FFEB3B", "#FFA000", "#fff8dc"],
        shapes: ["circle"],
        scalar: 0.9,
        gravity: 0.6,
        drift: 0,
        ticks: 180,
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [myRedemptions.length]);

  if (!member) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-muted-foreground">{t("common.loading")}</div>
      </div>
    );
  }

  return (
    <div className="lc-my-rewards-page min-h-screen p-4 pb-20 relative overflow-x-hidden" style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))', paddingLeft: 'max(1rem, env(safe-area-inset-left))', paddingRight: 'max(1rem, env(safe-area-inset-right))' }}>
      {/* Golden atmosphere glow */}
      <LegacyChrome>
      <div className="pointer-events-none fixed inset-0 z-0" style={{ background: "radial-gradient(ellipse 80% 50% at 50% 0%, rgba(251,191,36,0.13) 0%, rgba(245,158,11,0.06) 45%, transparent 75%)" }} />
      </LegacyChrome>

      <div className="max-w-2xl landscape:max-w-4xl mx-auto space-y-6 relative z-10">
        {/* Back button */}
        <LegacyChrome>
        <Link href={member?.role === "parent" ? "/" : "/kid-dashboard"}>
          <Button
            variant="outline"
            size="sm"
            className="lc-back-pill mb-4"
            data-testid="button-back"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            {t("common.back", "Zurück")}
          </Button>
        </Link>
        </LegacyChrome>

        {/* Floating chest */}
        <LegacyChrome>
        <div className="flex justify-center mb-2">
          <motion.div
            className="h-36 w-36 flex items-center justify-center"
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          >
            <img
              src="/nav-icons/chest.png"
              alt=""
              className="w-full h-full object-contain"
              style={{ filter: "drop-shadow(0 12px 32px rgba(251,191,36,0.45)) drop-shadow(0 4px 10px rgba(0,0,0,0.5))" }}
            />
          </motion.div>
        </div>
        </LegacyChrome>

        {allAcquiredRewards.length === 0 ? (
          <div className="grid grid-cols-1 gap-4">
            <Card className="lc-empty-state p-8 text-center bg-card/80 backdrop-blur-md rounded-2xl">
              <Gift className="lc-empty-state-icon h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <p className="lc-empty-state-description text-lg text-muted-foreground">{t("myRewards.noRewards")}</p>
              <p className="lc-empty-state-description text-sm text-muted-foreground mt-2">
                {t("myRewards.collectPoints")}
              </p>
            </Card>
          </div>
        ) : (
          <div className="space-y-6">
          {activeAcquiredRewards.length > 0 && (
          <div className={activeAcquiredRewards.length === 1 ? "grid grid-cols-1 max-w-md mx-auto gap-4" : "grid grid-cols-1 landscape:grid-cols-2 gap-4"}>
          {activeAcquiredRewards.map((redemption: any, index: number) => {
              // Joined shared reward card
              if (redemption._cardType === 'joined') {
                const sr = redemption;
                const rc = { glow: "rgba(251,191,36,0.35)", border: "rgba(251,191,36,0.55)", iconBg: "rgba(251,191,36,0.18)", textColor: "#fbbf24" };
                const myShare = sr.participants?.find((p: any) => p.memberId === member?.id);
                return (
                  <motion.div
                    key={`joined-${sr.id}`}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="lc-shared-reward-card rounded-2xl overflow-hidden"
                    style={{
                      background: "linear-gradient(160deg, rgba(30,20,10,0.92) 0%, rgba(20,15,8,0.97) 100%)",
                      border: `1.5px solid ${rc.border}`,
                      boxShadow: `0 0 0 1px rgba(255,255,255,0.04) inset, 0 8px 32px ${rc.glow.replace("0.35","0.28")}, 0 4px 24px ${rc.glow}`,
                    }}
                  >
                    <div className="flex justify-center pt-5 pb-3 relative">
                      <Sparkles className="absolute left-5 top-4 h-3.5 w-3.5 opacity-40" style={{ color: rc.textColor }} />
                      <Sparkles className="absolute right-5 top-5 h-3 w-3 opacity-30" style={{ color: rc.textColor }} />
                      <div
                        className="lc-shared-reward-icon h-16 w-16 rounded-full flex items-center justify-center overflow-hidden"
                        style={{ background: rc.iconBg, boxShadow: `0 0 28px ${rc.glow}, 0 0 8px ${rc.glow}` }}
                      >
                        <RewardIconDisplay icon={sr.rewardIconEmoji} imgClassName="w-10 h-10 object-contain drop-shadow-sm" textClassName="text-3xl leading-none" />
                      </div>
                    </div>
                    <div className="px-4 pb-4 space-y-3">
                      <h3 className="lc-shared-reward-title font-black text-xl text-center text-white leading-tight" style={{ fontFamily: "Fredoka, sans-serif", textShadow: `0 1px 8px ${rc.glow}` }}>
                        {sr.reward?.title}
                      </h3>
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <div className="lc-shared-reward-points flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold" style={{ background: rc.iconBg, color: rc.textColor, border: `1px solid ${rc.border}` }}>
                          <Coins className="h-3.5 w-3.5" />
                          <span>{t("myRewards.pointsSpent", { count: myShare?.pointsContributed ?? Math.ceil((sr.originalPointsSpent ?? sr.pointsSpent) / (sr.participants.length + 1)) })}</span>
                        </div>
                      </div>
                      <div className="lc-shared-reward-participants flex items-center gap-2 flex-wrap rounded-xl px-3 py-2 bg-white/5 border border-white/10">
                        <div className="flex items-center gap-1.5 text-xs text-white/50">
                          <Users className="h-3.5 w-3.5" />
                          <span>{t("rewardsBoard.sharedBy", { name: sr.member?.displayName })}</span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {sr.participants.map((p: any) => (
                            <div key={p.id} className="flex items-center gap-1.5">
                              <Avatar className="h-6 w-6 border-2 border-white/20">
                                <AvatarImage src={getAvatarUrl(p.member?.activeSkinId, p.member?.avatarUrl, p.member?.useCustomAvatar, p.member?.updatedAt)} />
                                <AvatarFallback className="text-xs font-bold text-white" style={{ backgroundColor: p.member?.color }}>
                                  {p.member?.displayName?.[0]}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-sm font-semibold text-white/80">{p.member?.displayName}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      {sr.sharingStatus === "sharing_active" && (
                        <Button
                          variant="outline"
                          className="w-full gap-2 rounded-xl font-bold border-red-500/40 text-red-400 bg-red-500/10 hover:bg-red-500/20"
                          onClick={() => leaveSharingMutation.mutate(sr.id)}
                          disabled={leaveSharingMutation.isPending}
                          data-testid={`button-leave-shared-${sr.id}`}
                        >
                          <LogOut className="h-4 w-4" />
                          {t("myRewards.leaveSharing")}
                        </Button>
                      )}
                    </div>
                  </motion.div>
                );
              }
              // Own reward card
              const typed = redemption as RedemptionWithDetails;
              const shared = sharedRewards.find(s => s.id === typed.id);
              // For active shares use the /api/rewards/shared data (has join actions)
              // For finalized/completed shares use sharingParticipants from /api/reward-redemptions
              const participants = shared?.participants ||
                typed.sharingParticipants?.map(p => ({
                  id: p.id,
                  memberId: p.memberId,
                  pointsContributed: p.pointsContributed,
                  joinedAt: "",
                  member: {
                    id: p.memberId,
                    displayName: p.displayName,
                    avatarUrl: p.avatarUrl,
                    activeSkinId: p.activeSkinId,
                    color: p.color,
                  },
                })) || [];
              const isSharing = typed.sharingStatus === "sharing_active";
              const isFinalized = typed.sharingStatus === "sharing_finalized";
              const canShare = (typed as any).reward?.shareable !== false && typed.status !== "completed" && typed.sharingStatus === "not_shared" && canUseSharedRewardsFeature;
              const canFinalize = isSharing && participants.length > 0;
              const canCancelSharing = isSharing && participants.length === 0;
              const canCancel = typed.status !== "completed" && typed.sharingStatus === "not_shared";

              const isCompleted = redemption.status === "completed";
              const isApproved = redemption.status === "approved";
              // All purchased rewards are always LEGENDARY (gold)
              const rarity = { glow: "rgba(251,191,36,0.35)", border: "rgba(251,191,36,0.55)", iconBg: "rgba(251,191,36,0.18)", textColor: "#fbbf24" };

              return (
                <motion.div
                  key={redemption.id}
                  initial={{ opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: index * 0.08, duration: 0.35, ease: "easeOut" }}
                >
                  {/* Premium collectible treasure card */}
                  <div
                    className="lc-purchased-reward-card rounded-2xl overflow-hidden"
                    style={{
                      background: "linear-gradient(160deg, rgba(30,20,10,0.92) 0%, rgba(20,15,8,0.97) 100%)",
                      border: `1.5px solid ${rarity.border}`,
                      boxShadow: `0 0 0 1px rgba(255,255,255,0.04) inset, 0 8px 0 ${rarity.glow.replace("0.35", "0.28")}, 0 12px 0 ${rarity.glow.replace("0.35", "0.14")}, 0 4px 24px ${rarity.glow}`,
                    }}
                  >
                      {/* Icon zone */}
                    <div className="flex justify-center pt-5 pb-3 relative">
                      {/* Decorative sparkle dots */}
                      <Sparkles className="absolute left-5 top-4 h-3.5 w-3.5 opacity-40" style={{ color: rarity.textColor }} />
                      <Sparkles className="absolute right-5 top-5 h-3 w-3 opacity-30" style={{ color: rarity.textColor }} />
                      {/* Icon with glow halo */}
                      <div
                        className="lc-purchased-reward-icon h-16 w-16 rounded-full flex items-center justify-center overflow-hidden"
                        style={{
                          background: rarity.iconBg,
                          boxShadow: `0 0 28px ${rarity.glow}, 0 0 8px ${rarity.glow}`,
                        }}
                      >
                        <RewardIconDisplay
                          icon={typed.rewardIconEmoji}
                          imgClassName="w-10 h-10 object-contain drop-shadow-sm"
                          textClassName="text-3xl leading-none"
                        />
                      </div>
                    </div>

                    {/* Content zone */}
                    <div className="px-4 pb-4 space-y-3">
                      {/* Title */}
                      <h3
                        className="lc-purchased-reward-title font-black text-xl text-center text-white leading-tight"
                        style={{ fontFamily: "Fredoka, sans-serif", textShadow: `0 1px 8px ${rarity.glow}` }}
                      >
                        {redemption.rewardTitle || t("myRewards.reward")}
                      </h3>

                      {/* Stats chips */}
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <div
                          className="lc-purchased-reward-points flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                          style={{ background: rarity.iconBg, color: rarity.textColor, border: `1px solid ${rarity.border}` }}
                        >
                          <Coins className="h-3.5 w-3.5" />
                          <span>{t("myRewards.pointsSpent", { count: redemption.pointsSpent })}</span>
                        </div>
                        <div className="lc-purchased-reward-date flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-white/5 text-white/60 border border-white/10">
                          <span>{redemption.redeemedAt ? new Date(redemption.redeemedAt).toLocaleDateString() : "-"}</span>
                        </div>
                      </div>

                      {/* Status badges */}
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <div
                          className={`lc-purchased-reward-status ${isCompleted ? "lc-purchased-reward-status-completed" : ""} flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold`}
                          data-testid={`badge-status-${redemption.id}`}
                          style={{ background: isCompleted ? "rgba(34,197,94,0.15)" : "rgba(255,255,255,0.08)", color: isCompleted ? "#4ade80" : "rgba(255,255,255,0.7)", border: isCompleted ? "1px solid rgba(34,197,94,0.4)" : "1px solid rgba(255,255,255,0.15)" }}
                        >
                          {isCompleted ? (
                            <><CheckCircle2 className="h-3.5 w-3.5" />{t("myRewards.fulfilled")}</>
                          ) : isApproved ? (
                            <><Clock className="h-3.5 w-3.5" />{t("myRewards.waiting")}</>
                          ) : (
                            <><Clock className="h-3.5 w-3.5" />{t("myRewards.pending")}</>
                          )}
                        </div>
                        {isSharing && (
                          <div className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold bg-violet-500/15 text-violet-300 border border-violet-400/30">
                            <Users className="h-3.5 w-3.5" />{t("myRewards.beingShared")}
                          </div>
                        )}
                        {isFinalized && (
                          <div className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold bg-white/8 text-white/60 border border-white/15">
                            <CheckCircle2 className="h-3.5 w-3.5" />{t("myRewards.shared")}
                          </div>
                        )}
                      </div>

                      {/* Participants */}
                      {participants.length > 0 && (
                        <div className="flex items-center gap-2 flex-wrap rounded-xl px-3 py-2 bg-white/5 border border-white/10">
                          <div className="flex items-center gap-1.5 text-xs text-white/50">
                            <Users className="h-3.5 w-3.5" />
                            <span>{t("myRewards.with")}:</span>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {participants.map(p => (
                              <div key={p.id} className="flex items-center gap-1.5">
                                <Avatar className="h-6 w-6 border-2 border-white/20">
                                  <AvatarImage src={getAvatarUrl(p.member.activeSkinId, p.member.avatarUrl, (p.member as any).useCustomAvatar, (p.member as any).updatedAt)} />
                                  <AvatarFallback className="text-xs font-bold text-white" style={{ backgroundColor: p.member.color }}>
                                    {p.member.displayName[0]}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-sm font-semibold text-white/80">{p.member.displayName}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Cancel Redemption */}
                      {canCancel && (
                        <Button
                          variant="outline"
                          className="w-full gap-2 h-11 rounded-xl border-red-500/30 text-red-400 bg-red-500/10 font-bold"
                          onClick={() => cancelRedemptionMutation.mutate(typed.id)}
                          disabled={cancelRedemptionMutation.isPending}
                          data-testid={`button-cancel-redemption-${typed.id}`}
                        >
                          <X className="h-4 w-4" />
                          {t("rewardsBoard.cancelRedemption")}
                        </Button>
                      )}

                      {/* Sharing Actions */}
                      {(canShare || canFinalize || canCancelSharing) && (
                        <div className="flex flex-col gap-2">
                          {canShare && (
                            <Button
                              className="w-full gap-2 h-11 rounded-xl font-bold"
                              style={{ background: `linear-gradient(135deg, ${rarity.textColor}33, ${rarity.textColor}22)`, border: `1px solid ${rarity.border}`, color: rarity.textColor }}
                              onClick={() => startSharingMutation.mutate(typed.id)}
                              disabled={startSharingMutation.isPending}
                              data-testid={`button-share-${typed.id}`}
                            >
                              <Share2 className="h-4 w-4" />
                              {t("myRewards.share")}
                            </Button>
                          )}
                          {canCancelSharing && (
                            <Button
                              variant="outline"
                              className="w-full gap-2 h-11 rounded-xl border-white/20 text-white/70 font-bold"
                              onClick={() => cancelSharingMutation.mutate(typed.id)}
                              disabled={cancelSharingMutation.isPending}
                              data-testid={`button-cancel-share-${typed.id}`}
                            >
                              <X className="h-4 w-4" />
                              {t("myRewards.cancelSharing")}
                            </Button>
                          )}
                          {canFinalize && (
                            <Button
                              className="w-full gap-2 h-11 rounded-xl font-bold text-white"
                              style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", boxShadow: "0 4px 12px rgba(34,197,94,0.4)" }}
                              onClick={() => finalizeSharingMutation.mutate(typed.id)}
                              disabled={finalizeSharingMutation.isPending}
                              data-testid={`button-finalize-${typed.id}`}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              {t("myRewards.finalize")}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
          )}

          {/* Compact frameless tile grid for fulfilled/completed rewards */}
          {completedAcquiredRewards.length > 0 && (
            <div className="space-y-3 pt-2" data-testid="completed-my-rewards-section">
              <div className="flex items-center justify-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                <h2
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: "Fredoka, sans-serif", textShadow: "0 1px 4px rgba(0,0,0,0.65)" }}
                >
                  {t("myRewards.fulfilled")}
                </h2>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-300">
                  {completedAcquiredRewards.length}
                </span>
              </div>
              <div
                className="flex flex-wrap justify-center gap-3"
                data-testid="completed-my-rewards-grid"
              >
                {completedAcquiredRewards.map((item: any) => {
                  const isJoined = item._cardType === "joined";
                  const title = isJoined
                    ? (item.reward?.title || t("kidDashboard.reward"))
                    : (item.rewardTitle || t("kidDashboard.reward"));
                  const icon = item.rewardIconEmoji;
                  const myShare = isJoined
                    ? item.participants?.find((p: any) => p.memberId === member?.id)
                    : null;
                  const points = isJoined
                    ? (myShare?.pointsContributed ?? Math.ceil((item.originalPointsSpent ?? item.pointsSpent) / ((item.participants?.length || 0) + 1)))
                    : item.pointsSpent;

                  return (
                    <div
                      key={`${item._cardType}-${item.id}`}
                      data-testid={`card-completed-reward-${item.id}`}
                      onClick={() => setSelectedCompletedReward(item)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedCompletedReward(item);
                        }
                      }}
                      className="group relative flex w-[calc(50%-0.375rem)] sm:w-44 flex-col items-center justify-between gap-2 rounded-xl border-0 bg-card/85 dark:bg-[#132238]/88 backdrop-blur-sm p-3 text-center cursor-pointer transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCompletedReward(item);
                        }}
                        aria-label={t("common.details", "Details")}
                        data-testid={`button-completed-reward-info-${item.id}`}
                        className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-muted/70 text-muted-foreground hover:bg-primary/15 hover:text-primary transition-colors"
                      >
                        <Info className="h-3.5 w-3.5" />
                      </button>

                      <div className="relative mt-1">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/15">
                          <RewardIconDisplay
                            icon={icon}
                            imgClassName="w-7 h-7 object-contain"
                            textClassName="text-2xl leading-none"
                          />
                        </div>
                        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      </div>

                      <div className="min-w-0 w-full space-y-0.5">
                        <p className="text-xs sm:text-sm font-bold leading-snug line-clamp-2 text-foreground">
                          {title}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {t("myRewards.pointsSpent", { count: points })}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          </div>
        )}
      </div>

      {/* Completed Reward Details Dialog */}
      <Dialog
        open={!!selectedCompletedReward}
        onOpenChange={(open) => {
          if (!open) setSelectedCompletedReward(null);
        }}
      >
        <DialogContent className="sm:max-w-md" data-testid="dialog-completed-my-reward-details">
          {selectedCompletedReward && (() => {
            const isJoined = selectedCompletedReward._cardType === "joined";
            const title = isJoined
              ? (selectedCompletedReward.reward?.title || t("kidDashboard.reward"))
              : (selectedCompletedReward.rewardTitle || t("kidDashboard.reward"));
            const myShare = isJoined
              ? selectedCompletedReward.participants?.find((p: any) => p.memberId === member?.id)
              : null;
            const points = isJoined
              ? (myShare?.pointsContributed ?? Math.ceil((selectedCompletedReward.originalPointsSpent ?? selectedCompletedReward.pointsSpent) / ((selectedCompletedReward.participants?.length || 0) + 1)))
              : selectedCompletedReward.pointsSpent;
            const participants = isJoined
              ? (selectedCompletedReward.participants || [])
              : (selectedCompletedReward.sharingParticipants || []);

            return (
              <>
                <DialogHeader>
                  <div className="flex items-start justify-between gap-3 pr-6">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-500/15">
                        <RewardIconDisplay
                          icon={selectedCompletedReward.rewardIconEmoji}
                          imgClassName="w-8 h-8 object-contain"
                          textClassName="text-2xl leading-none"
                        />
                      </div>
                      <div className="min-w-0">
                        <DialogTitle className="text-lg font-accent leading-snug">
                          {title}
                        </DialogTitle>
                        <DialogDescription className="mt-0.5">
                          {selectedCompletedReward.redeemedAt
                            ? new Date(selectedCompletedReward.redeemedAt).toLocaleDateString()
                            : "-"}
                        </DialogDescription>
                      </div>
                    </div>
                    <Badge className="shrink-0 gap-1 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/35 hover:bg-emerald-500/15">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t("myRewards.fulfilled")}
                    </Badge>
                  </div>
                </DialogHeader>

                <div className="space-y-4 pt-1">
                  <div className="flex items-center gap-2 text-sm flex-wrap">
                    <Badge variant="outline" className="gap-1.5">
                      <Coins className="h-3.5 w-3.5" />
                      {t("myRewards.pointsSpent", { count: points })}
                    </Badge>
                    {(isJoined || selectedCompletedReward.sharingStatus === "sharing_finalized") && (
                      <Badge variant="secondary" className="gap-1.5">
                        <Users className="h-3.5 w-3.5" />
                        {t("kidDashboard.shared")}
                      </Badge>
                    )}
                  </div>

                  {participants.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap rounded-xl bg-muted/40 px-3 py-2">
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Users className="h-3.5 w-3.5" />
                        <span>
                          {isJoined && selectedCompletedReward.member?.displayName
                            ? t("rewardsBoard.sharedBy", { name: selectedCompletedReward.member.displayName })
                            : `${t("rewardsBoard.sharedWith")}:`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {participants.map((p: any) => {
                          const person = isJoined ? p.member : p;
                          return (
                            <div key={p.id} className="flex items-center gap-1.5">
                              <Avatar className="h-6 w-6">
                                <AvatarImage src={getAvatarUrl(person?.activeSkinId, person?.avatarUrl, person?.useCustomAvatar, person?.updatedAt)} />
                                <AvatarFallback
                                  className="text-white text-xs font-bold"
                                  style={{ backgroundColor: person?.color }}
                                >
                                  {person?.displayName?.[0]}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-sm font-medium">{person?.displayName}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
