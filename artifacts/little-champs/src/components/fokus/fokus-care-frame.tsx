import { createContext, useContext, useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { FamilyMember, Task } from "@shared/schema";
import { useWebSocket } from "@/hooks/useWebSocket";
import { TaskDialog } from "@/components/task-dialog";
import { RewardDialog } from "@/components/reward-dialog";
import { TaskCompletionDialog } from "@/components/task-completion-dialog";
import { NotificationBell } from "@/components/notification-bell";
import { ProfileMenu } from "@/components/profile-menu";
import { SwitchMemberDialog } from "@/components/switch-member-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { FokusCareSidebar } from "./fokus-care-sidebar";
import { FokusCareMobileNav } from "./fokus-care-mobile-nav";
import { FokusIosCareTabBar, IOS_CARE_ACTION_ICONS, useFokusIos } from "./fokus-ios";
import "./fokus-ios.css";
import { FokusAvatar } from "./fokus-avatar";
import { useFokusDeepLink } from "./use-fokus-deep-link";
import { useFokusTaskActions } from "./use-fokus-task-actions";
import { useFokusMemberSwitch } from "./use-fokus-member-switch";

export type FokusFamilyData = {
  familyName: string;
  subscriptionTier: string;
  singleDeviceMode?: boolean;
  trialEndsAt?: string | null;
  language?: string;
  timezone?: string;
  categoryNames?: { household?: string; school?: string; selfCare?: string; other?: string } | null;
};

type CareContext = {
  member: FamilyMember;
  members: FamilyMember[];
  family?: FokusFamilyData;
  isRealParent: boolean;
  openNewTask: () => void;
  openEditTask: (task: Task) => void;
  /** Same routing as the parent dashboard: proof tasks open the photo dialog. */
  completeTask: (task: Task) => void;
  requestDelete: (task: Task) => void;
  completingTaskId: string | null;
  openSendPoints: () => void;
  openAddReward: () => void;
  assigneeText: (task: Task) => string;
};

const Ctx = createContext<CareContext | null>(null);
export function useFokusCare() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useFokusCare must be used inside FokusCareFrame");
  return ctx;
}

/**
 * Shared Fokus care shell (sidebar, header, every task/reward/points dialog).
 * Handles ?action=send-points|add-reward|add-task on any care page.
 */
export function FokusCareFrame({ title, subtitle, back, actions: headerActions, testId, children }: { title?: string; subtitle?: string; back?: ReactNode; actions?: ReactNode; testId: string; children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const [, navigate] = useLocation();
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [proofTask, setProofTask] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [rewardOpen, setRewardOpen] = useState(false);
  const [pointsOpen, setPointsOpen] = useState(false);
  const [recipients, setRecipients] = useState<string[]>([]);
  const [amount, setAmount] = useState("");

  const { data: member } = useQuery<FamilyMember>({ queryKey: ["/api/family-members/current"] });
  const { data: realMember } = useQuery<FamilyMember>({ queryKey: ["/api/family-members/real"] });
  const { data: members = [] } = useQuery<FamilyMember[]>({ queryKey: ["/api/family-members"], enabled: !!member });
  const { data: family } = useQuery<FokusFamilyData>({ queryKey: ["/api/families/current"], enabled: !!member });
  const pendingTasksQuery = useQuery<{ count: number }>({ queryKey: ["/api/tasks/pending-count"], enabled: !!member });
  useWebSocket(member?.familyName || null);

  const actions = useFokusTaskActions({
    memberId: member?.id,
    memberRole: member?.role,
    onCompleted: () => setProofTask(null),
    onSaved: () => { setTaskDialogOpen(false); setEditing(null); },
    onRewardSaved: () => setRewardOpen(false),
    onPointsSent: () => { setPointsOpen(false); setRecipients([]); setAmount(""); },
  });

  const openSendPoints = () => { setRecipients([]); setAmount(""); setPointsOpen(true); };
  const openAddReward = () => setRewardOpen(true);
  const openNewTask = () => { setEditing(null); setTaskDialogOpen(true); };
  useFokusDeepLink(!!member, { "send-points": openSendPoints, "add-reward": openAddReward, "add-task": openNewTask });

  const sw = useFokusMemberSwitch();
  const ios = useFokusIos();


  if (!member) return null;
  const isRealParent = realMember?.role === "parent";
  const nameById = new Map(members.map((m) => [m.id, m.displayName]));
  const pts = parseInt(amount, 10);
  const approvals = pendingTasksQuery.data?.count ?? 0;
  const headerTools = (
    <>
      <NotificationBell familyLanguage={family?.language ?? "en"} memberRole="parent" />
      <ProfileMenu
        member={member}
        isParent
        isRealParent={isRealParent}
        familyMemberCount={members.length}
        onEditProfile={() => navigate("/settings")}
        onSwitchMember={() => sw.setOpen(true)}
      />
    </>
  );
  const pointsValid = recipients.length > 0 && !!pts && pts >= 1 && pts <= 1000;

  const ctx: CareContext = {
    member,
    members,
    family,
    isRealParent,
    openNewTask,
    openEditTask: (task) => { setEditing(task); setTaskDialogOpen(true); },
    completeTask: (task) => {
      if (task.requiresProof) setProofTask(task);
      else actions.complete.mutate({ taskId: task.id });
    },
    requestDelete: setDeleting,
    completingTaskId: actions.complete.isPending ? actions.complete.variables?.taskId ?? null : null,
    openSendPoints,
    openAddReward,
    assigneeText: (task) => {
      const ids = (task as any).assignedMemberCompletions?.map((m: { memberId: string }) => m.memberId)
        ?? (task.sharedMemberIds?.length ? task.sharedMemberIds : []);
      const names = ids.map((id: string) => nameById.get(id)).filter(Boolean);
      return names.length ? names.join(", ") : t("fokus.assignedNone");
    },
  };

  return (
    <Ctx.Provider value={ctx}>
      {ios ? (
        <div className="fki-shell fki-care" data-testid={testId}>
          <header className="fki-top">
            <span className="fki-brand">Little Champs</span>
            <div className="fki-top-actions">
              {headerActions}
              {headerTools}
            </div>
          </header>
          <main className="fki-content" id="main-content">
            <div className="fki-hello">
              {back}
              <h1 data-testid="text-fokus-family">{title ?? family?.familyName ?? member.familyName}</h1>
              {subtitle !== "" && <p>{subtitle ?? new Intl.DateTimeFormat(i18n.language, { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</p>}
            </div>
            {children}
          </main>
          <FokusIosCareTabBar
            approvals={approvals}
            actions={[
              { id: "new-task", icon: IOS_CARE_ACTION_ICONS.newTask, label: t("fokus.addTask"), run: openNewTask },
              { id: "send-points", icon: IOS_CARE_ACTION_ICONS.sendPoints, label: t("fokus.sendPoints"), run: openSendPoints },
              { id: "add-reward", icon: IOS_CARE_ACTION_ICONS.addReward, label: t("fokus.addReward"), run: openAddReward },
            ]}
          />
        </div>
      ) : (
        <div className="fk-shell" data-testid={testId}>
          <FokusCareSidebar approvals={approvals} memberName={member.displayName} memberColor={member.color} />
          <main className="fk-main" id="main-content">
            <header className="fk-head">
              <div className="min-w-0">
                {back}
                <h1 className="fk-h1" data-testid="text-fokus-family">{title ?? family?.familyName ?? member.familyName}</h1>
                {subtitle !== "" && <p className="fk-sub">{subtitle ?? new Intl.DateTimeFormat(i18n.language, { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</p>}
              </div>
              <div className="flex items-center gap-2">
                {headerActions}
                {headerTools}
              </div>
            </header>
            {children}
          </main>
          <FokusCareMobileNav approvals={approvals} />
        </div>
      )}

      <TaskDialog
        open={taskDialogOpen}
        onOpenChange={(open) => { setTaskDialogOpen(open); if (!open) setEditing(null); }}
        onSubmit={(data) => editing ? actions.update.mutate({ id: editing.id, data }) : actions.create.mutate(data)}
        isSubmitting={actions.create.isPending || actions.update.isPending}
        familyName={member.familyName}
        createdBy={member.id}
        editingTask={editing}
        familyMembers={members}
        subscriptionTier={family?.subscriptionTier ?? "free"}
        trialEndsAt={family?.trialEndsAt}
        categoryNames={family?.categoryNames}
      />
      <TaskCompletionDialog
        open={!!proofTask}
        onOpenChange={(open) => { if (!open) setProofTask(null); }}
        task={proofTask}
        onComplete={(taskId, proofPhotoUrl) => actions.complete.mutate({ taskId, proofPhotoUrl })}
        isSubmitting={actions.complete.isPending}
      />
      <RewardDialog
        open={rewardOpen}
        onOpenChange={setRewardOpen}
        onSubmit={(data) => actions.createReward.mutate(data)}
        isSubmitting={actions.createReward.isPending}
        familyName={member.familyName}
        reward={null}
      />

      <AlertDialog open={!!deleting} onOpenChange={(open) => { if (!open) setDeleting(null); }}>
        <AlertDialogContent data-testid="dialog-fokus-delete-task">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("fokus.m.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("fokus.m.deleteBody", { title: deleting?.title ?? "" })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-fokus-delete-cancel">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-fokus-delete-confirm"
              onClick={() => { if (deleting) actions.remove.mutate(deleting.id); setDeleting(null); }}
            >
              {t("fokus.m.deleteConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={pointsOpen} onOpenChange={(open) => { setPointsOpen(open); if (!open) { setRecipients([]); setAmount(""); } }}>
        <DialogContent className="fk-dialog max-w-sm" data-testid="dialog-send-points" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{t("dashboard.sendPoints", "Punkte senden")}</DialogTitle>
            <DialogDescription>{t("dashboard.sendPointsDesc", "Wähle Familienmitglieder aus und sende ihnen Bonuspunkte.")}</DialogDescription>
          </DialogHeader>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold mb-1">{t("dashboard.selectRecipients", "Empfänger")}</legend>
            <div className="fk-recipients">
              {members.filter((m) => m.id !== member.id).map((m) => {
                const selected = recipients.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={selected}
                    className="fk-recipient"
                    onClick={() => setRecipients((prev) => selected ? prev.filter((id) => id !== m.id) : [...prev, m.id])}
                    data-testid={`button-recipient-${m.id}`}
                  >
                    <FokusAvatar name={m.displayName} color={m.color} size="sm" />
                    <span className="min-w-0 flex-1 text-left">
                      <span className="fk-task-title truncate">{m.displayName}</span>
                      <span className="fk-task-meta">{m.role === "child" ? t("fokus.m.memberRole") : t("fokus.care")} · {t("fokus.points", { count: m.totalPoints })}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <label className="block space-y-1">
            <span className="text-sm font-semibold">{t("dashboard.sendPointsAmount", "Anzahl Punkte")}</span>
            <input
              type="number"
              min={1}
              max={1000}
              inputMode="numeric"
              className="fk-input"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              data-testid="input-points-amount"
            />
            <span className="fk-muted block">{t("dashboard.sendPointsMax", "Maximal 1.000 Punkte pro Übertragung")}</span>
          </label>
          <DialogFooter className="gap-2">
            <button type="button" className="fk-btn" onClick={() => setPointsOpen(false)} data-testid="button-cancel-send-points">{t("common.cancel")}</button>
            <button
              type="button"
              className="fk-btn fk-btn-primary"
              disabled={!pointsValid || actions.awardPoints.isPending}
              onClick={() => { if (pointsValid) actions.awardPoints.mutate({ memberIds: recipients, points: pts, operationId: crypto.randomUUID() }); }}
              data-testid="button-confirm-send-points"
            >
              {actions.awardPoints.isPending ? t("common.loading") : t("dashboard.sendPointsConfirm", "Punkte senden")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {isRealParent && (
        <SwitchMemberDialog
          open={sw.open}
          onOpenChange={sw.setOpen}
          members={members}
          currentMember={member}
          familyData={family as any}
          onSwitch={(params) => sw.switchTo(params)}
          isSubmitting={sw.isPending}
        />
      )}
    </Ctx.Provider>
  );
}
