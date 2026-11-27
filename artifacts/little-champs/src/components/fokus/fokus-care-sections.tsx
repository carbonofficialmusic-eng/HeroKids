import { lazy, Suspense, useState } from "react";
import { Link } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { MessageSquare, Pencil, Plus, Send, Trash2, Trophy } from "lucide-react";
import type { Reward } from "@shared/schema";
import { apiRequest, getDevHeaders, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { RewardIconDisplay } from "@/lib/reward-icon";
import { RewardDialog } from "@/components/reward-dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { FokusEmbedProvider } from "./fokus-embed";
import { useFokusCare } from "./fokus-care-frame";
import "./fokus-care-sections.css";

const RewardsBoard = lazy(() => import("@/pages/rewards-board"));
const FamilyGoals = lazy(() => import("@/pages/family-goals"));

function SectionLoading() {
  return <div className="fkc-stack" aria-busy="true"><div className="fk-skeleton" /><div className="fk-skeleton" /></div>;
}

function invalidateRewards() {
  for (const key of ["/api/rewards", "/api/reward-redemptions", "/api/reward-redemptions/pending-count", "/api/family-members/current", "/api/family-members"]) {
    queryClient.invalidateQueries({ queryKey: [key] });
  }
}

function CatalogCard({ reward, points, onEdit, onDelete }: { reward: Reward; points: number; onEdit: () => void; onDelete: () => void }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const pct = Math.min((points / reward.pointThreshold) * 100, 100);
  const remaining = Math.max(reward.pointThreshold - points, 0);
  const ready = points >= reward.pointThreshold;
  const redeem = useMutation({
    mutationFn: async (operationId: string) => {
      const res = await fetch(`/api/rewards/${reward.id}/redeem`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getDevHeaders() },
        credentials: "include",
        body: JSON.stringify({ operationId }),
      });
      if (!res.ok) throw new Error("Failed to redeem reward");
      return res.json();
    },
    onSuccess: invalidateRewards,
    onError: () => toast({ variant: "destructive", title: t("kidDashboard.error"), description: t("kidDashboard.rewardRequestError") }),
  });
  return (
    <li className="fkc-reward" data-testid={`card-care-reward-${reward.id}`}>
      <div className="fkc-reward-icon" aria-hidden="true">
        <RewardIconDisplay icon={reward.iconEmoji} imgClassName="w-full h-full object-contain" textClassName="text-xl leading-none" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="fkc-reward-top">
          <span className="fk-task-title truncate" data-testid={`text-care-reward-title-${reward.id}`}>{reward.title}</span>
          <span className="fkc-pill">{t("fokus.m.pointsShort", { count: reward.pointThreshold })}</span>
        </div>
        {reward.description && <p className="fk-task-meta">{reward.description}</p>}
        <div className="fk-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
          <span style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
        <div className="fkc-reward-actions">
          <button
            type="button"
            className="fk-btn fk-btn-primary fkc-sm"
            disabled={!ready || redeem.isPending}
            onClick={() => { if (ready && !redeem.isPending) redeem.mutate(crypto.randomUUID()); }}
            data-testid={`button-care-redeem-${reward.id}`}
          >
            {redeem.isPending ? t("dashboard.redeeming") : ready ? t("dashboard.redeemNow") : t("fokus.m.pointsMissing", { count: remaining })}
          </button>
          <button type="button" className="fk-btn fkc-sm" onClick={onEdit} aria-label={`${t("common.edit")}: ${reward.title}`} data-testid={`button-care-edit-reward-${reward.id}`}>
            <Pencil className="h-4 w-4" aria-hidden="true" /> {t("common.edit")}
          </button>
          <button type="button" className="fk-btn fkc-sm fkc-danger" onClick={onDelete} aria-label={`${t("common.delete")}: ${reward.title}`} data-testid={`button-care-delete-reward-${reward.id}`}>
            <Trash2 className="h-4 w-4" aria-hidden="true" /> {t("common.delete")}
          </button>
        </div>
      </div>
    </li>
  );
}

export function FokusCareRewardsContent() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const care = useFokusCare();
  const [selected, setSelected] = useState<Reward | null>(null);
  const [deleting, setDeleting] = useState<Reward | null>(null);
  const rewardsQ = useQuery<Reward[]>({ queryKey: ["/api/rewards"], refetchInterval: 30_000 });
  const active = (rewardsQ.data ?? []).filter((r) => r.isActive).sort((a, b) => {
    const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return db - da;
  });

  const update = useMutation({
    mutationFn: async ({ rewardId, data }: { rewardId: string; data: unknown }) => apiRequest("PUT", `/api/rewards/${rewardId}`, data),
    onSuccess: () => { invalidateRewards(); setSelected(null); },
    onError: (e: any) => toast({ variant: "destructive", title: t("common.error"), description: e?.message || t("errors.somethingWrong") }),
  });
  const remove = useMutation({
    mutationFn: async (rewardId: string) => apiRequest("DELETE", `/api/rewards/${rewardId}`, {}),
    onSuccess: () => { invalidateRewards(); setDeleting(null); },
    onError: (e: any) => toast({ variant: "destructive", title: t("toast.failedDelete"), description: e?.message || t("toast.couldNotDeleteReward") }),
  });

  return (
    <div className="fkc" data-testid="fokus-care-rewards">
      <section className="fk-card" aria-labelledby="fkc-catalog">
        <div className="fk-card-head">
          <h2 id="fkc-catalog" className="fk-h2">{t("fokus.m.navRewards")}</h2>
        </div>
        <div className="fkc-catalog-actions" role="group" aria-labelledby="fkc-catalog" data-testid="fokus-care-reward-actions">
          <button type="button" className="fk-btn fk-btn-primary fkc-sm" onClick={care.openAddReward} data-testid="button-care-add-reward">
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{t("rewards.createRewardButton")}</span>
          </button>
          <button type="button" className="fk-btn fkc-sm" onClick={care.openSendPoints} data-testid="link-fokus-send-points">
            <Send className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{t("fokus.sendPoints")}</span>
          </button>
        </div>
        <p className="fk-task-meta">{t("fokus.points", { count: care.member.totalPoints })} · {t("fokus.available")}</p>
        {rewardsQ.isLoading ? (
          <div className="fkc-stack" aria-busy="true"><div className="fk-skeleton" /><div className="fk-skeleton" /><div className="fk-skeleton" /></div>
        ) : rewardsQ.isError ? (
          <div className="fk-empty" role="alert">
            <span>{t("fokus.loadError")}</span>
            <button type="button" className="fk-btn fkc-sm" onClick={() => rewardsQ.refetch()} data-testid="button-care-rewards-retry">{t("fokus.retry")}</button>
          </div>
        ) : active.length === 0 ? (
          <div className="fk-empty" data-testid="fokus-care-rewards-empty">
            <span>{t("fokus.m.noRewards")}</span>
            <button type="button" className="fk-btn fkc-sm" onClick={care.openAddReward}>
              <Plus className="h-4 w-4" aria-hidden="true" /> {t("rewards.createRewardButton")}
            </button>
          </div>
        ) : (
          <ul className="fkc-rewards">
            {active.map((r) => (
              <CatalogCard key={r.id} reward={r} points={care.member.totalPoints} onEdit={() => { if (!update.isPending) setSelected(r); }} onDelete={() => setDeleting(r)} />
            ))}
          </ul>
        )}
      </section>

      <div className="fk-embed fkc-embed">
        <FokusEmbedProvider><Suspense fallback={<SectionLoading />}><RewardsBoard /></Suspense></FokusEmbedProvider>
      </div>

      <RewardDialog
        open={!!selected}
        onOpenChange={(o) => { if (!o && !update.isPending) setSelected(null); }}
        onSubmit={(data) => { if (selected) update.mutate({ rewardId: selected.id, data }); }}
        isSubmitting={update.isPending}
        familyName={care.member.familyName}
        reward={selected}
      />
      <AlertDialog open={!!deleting} onOpenChange={(o) => { if (!o && !remove.isPending) setDeleting(null); }}>
        <AlertDialogContent data-testid="dialog-care-delete-reward">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.delete")}: {deleting?.title}</AlertDialogTitle>
            <AlertDialogDescription>{t("common.confirm")}?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending} data-testid="button-care-delete-reward-cancel">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              onClick={(e) => { e.preventDefault(); if (deleting) remove.mutate(deleting.id); }}
              data-testid="button-care-delete-reward-confirm"
            >
              {remove.isPending ? t("common.loading") : t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function FokusCareCommunityContent() {
  const { t } = useTranslation();
  return (
    <div className="fkc" data-testid="fokus-care-community">
      <div className="fkc-links">
        <Link href="/chat" className="fk-pinbar" data-testid="link-care-chat">
          <span className="fk-section-icon" aria-hidden="true"><MessageSquare className="h-4 w-4" /></span>
          <span className="fk-task-title">{t("fokus.m.chat")}</span>
        </Link>
        <Link href="/leaderboard" className="fk-pinbar" data-testid="link-care-leaderboard">
          <span className="fk-section-icon" aria-hidden="true"><Trophy className="h-4 w-4" /></span>
          <span className="fk-task-title">{t("fokus.ranking")}</span>
        </Link>
      </div>
      <section aria-label={t("fokus.goalsAndPolls")}>
        <h2 className="fk-h2 fkc-h">{t("fokus.goalsAndPolls")}</h2>
        <div className="fk-embed fkc-embed">
          <FokusEmbedProvider><Suspense fallback={<SectionLoading />}><FamilyGoals /></Suspense></FokusEmbedProvider>
        </div>
      </section>
    </div>
  );
}
