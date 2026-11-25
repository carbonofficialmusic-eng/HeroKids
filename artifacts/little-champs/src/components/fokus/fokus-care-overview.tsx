import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { CalendarDays, CheckCircle2, ChevronRight, MessageSquare, Mountain, Plus, Send } from "lucide-react";
import type { FamilyMember, Task, FamilyGoal } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/useWebSocket";
import { TaskDialog } from "@/components/task-dialog";
import { NotificationBell } from "@/components/notification-bell";
import { ProfileMenu } from "@/components/profile-menu";
import { SwitchMemberDialog } from "@/components/switch-member-dialog";
import { FokusCareSidebar } from "./fokus-care-sidebar";
import { FokusAvatar } from "./fokus-avatar";

type FamilyData = {
  familyName: string;
  subscriptionTier: string;
  singleDeviceMode?: boolean;
  trialEndsAt?: string | null;
  language?: string;
  timezone?: string;
  categoryNames?: { household?: string; school?: string; selfCare?: string; other?: string } | null;
};
type Filter = "all" | "daily" | "weekly";

/** Fokus care overview (replaces the parent dashboard presentation only). Real data, existing endpoints. */
export function FokusCareOverview() {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [filter, setFilter] = useState<Filter>("all");
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);

  const { data: member } = useQuery<FamilyMember>({ queryKey: ["/api/family-members/current"] });
  const { data: realMember } = useQuery<FamilyMember>({ queryKey: ["/api/family-members/real"] });
  const { data: members = [] } = useQuery<FamilyMember[]>({ queryKey: ["/api/family-members"], enabled: !!member });
  const { data: family } = useQuery<FamilyData>({ queryKey: ["/api/families/current"], enabled: !!member });
  const tasksQuery = useQuery<Task[]>({ queryKey: ["/api/tasks"], enabled: !!member, refetchInterval: 30_000 });
  const { data: appointments = [] } = useQuery<Task[]>({ queryKey: ["/api/appointments"], enabled: !!member });
  const { data: goals = [] } = useQuery<FamilyGoal[]>({ queryKey: ["/api/family-goals"], enabled: !!member });
  const pendingTasksQuery = useQuery<{ count: number }>({ queryKey: ["/api/tasks/pending-count"], enabled: !!member });
  const pendingRedemptionsQuery = useQuery<{ count: number }>({ queryKey: ["/api/reward-redemptions/pending-count"], enabled: !!member });
  const pendingTasks = pendingTasksQuery.data;
  useWebSocket(member?.familyName || null);

  const createTask = useMutation({
    mutationFn: async (data: any) => apiRequest("POST", "/api/tasks", {
      ...data,
      dueDate: data.dueDate && data.dueDate.trim() !== "" ? data.dueDate : null,
      dueTime: data.dueDate && data.dueTime ? data.dueTime : null,
      durationMinutes: data.dueDate && data.durationMinutes ? data.durationMinutes : null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      setTaskDialogOpen(false);
    },
    onError: (error: Error) => toast({ title: t("common.error"), description: error.message, variant: "destructive" }),
  });

  const switchMember = useMutation({
    mutationFn: async (params: { memberId: string | null; pinCode?: string }) => (await apiRequest("POST", "/api/family-members/switch", params)).json(),
    onSuccess: (data: any) => {
      if (data?.member) queryClient.setQueryData(["/api/family-members/current"], data.member);
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/skins"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stars"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
      if (data?.member?.role === "child") navigate("/kid-dashboard");
      // Keep the existing profile-switch cover until the new member has painted.
      requestAnimationFrame(() => requestAnimationFrame(() => setSwitchOpen(false)));
    },
    onError: (error: any) => toast({ title: t("toast.failedSwitchMember"), description: error?.message || t("toast.unableSwitchMember"), variant: "destructive" }),
  });

  const nameById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const activeTasks = useMemo(() => (tasksQuery.data ?? []).filter((task) => task.status === "active" && !task.dueDate), [tasksQuery.data]);
  const visibleTasks = activeTasks.filter((task) =>
    filter === "all" ? true : filter === "daily" ? task.recurrence === "daily" || task.recurrence === "weekdays" : task.recurrence === "weekly");
  const goal = goals.find((g) => g.isActive);
  // /api/appointments returns one-off dated tasks (not archived), sorted by date/time,
  // including past ones. Keep today and later in the family's own timezone.
  const familyToday = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-CA", { timeZone: family?.timezone || "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    } catch {
      return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    }
  }, [family?.timezone]);
  const upcoming = useMemo(() => [...appointments]
    .filter((a) => a.dueDate && String(a.dueDate).slice(0, 10) >= familyToday)
    .sort((a, b) => `${a.dueDate}${a.dueTime ?? ""}`.localeCompare(`${b.dueDate}${b.dueTime ?? ""}`))
    .slice(0, 3), [appointments, familyToday]);

  if (!member) return null;
  const isRealParent = realMember?.role === "parent";
  const dateLabel = new Intl.DateTimeFormat(i18n.language, { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const recurrenceLabel = (r: string) => r === "daily" || r === "weekdays" ? t("fokus.daily") : r === "weekly" ? t("fokus.weekly") : "";
  // Never show a fabricated zero: loading shows a placeholder, errors say so.
  const countOf = (q: { isLoading: boolean; isError: boolean; data?: { count: number } }) =>
    q.isError ? { text: "!", error: true } : q.isLoading || !q.data ? { text: "–", error: false } : { text: String(q.data.count), error: false };
  const stats = [
    { label: t("fokus.open"), ...countOf({ isLoading: tasksQuery.isLoading, isError: tasksQuery.isError, data: tasksQuery.data ? { count: activeTasks.length } : undefined }), tone: "neutral", href: "/tasks" },
    { label: t("fokus.toApprove"), ...countOf(pendingTasksQuery), tone: "amber", href: "/approvals" },
    { label: t("fokus.redemptionsOpen"), ...countOf(pendingRedemptionsQuery), tone: "green", href: "/rewards-board" },
  ];

  return (
    <div className="fk-shell" data-testid="fokus-care-overview">
      <FokusCareSidebar approvals={pendingTasks?.count ?? 0} memberName={member.displayName} memberColor={member.color} />
      <main className="fk-main">
        <header className="fk-head">
          <div className="min-w-0">
            <h1 className="fk-h1" data-testid="text-fokus-family">{family?.familyName ?? member.familyName}</h1>
            <p className="fk-sub">{dateLabel}</p>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell familyLanguage={family?.language ?? "en"} memberRole="parent" />
            <ProfileMenu
              member={member}
              isParent
              isRealParent={isRealParent}
              familyMemberCount={members.length}
              onEditProfile={() => navigate("/settings")}
              onSwitchMember={() => setSwitchOpen(true)}
            />
          </div>
        </header>

        <div className="fk-actions">
          <button type="button" className="fk-btn fk-btn-primary" onClick={() => setTaskDialogOpen(true)} data-testid="button-fokus-add-task">
            <Plus className="h-4 w-4" aria-hidden="true" /> {t("fokus.addTask")}
          </button>
          <Link href="/tasks?action=add-reward" className="fk-btn" data-testid="link-fokus-add-reward"><Plus className="h-4 w-4" aria-hidden="true" /> {t("fokus.addReward")}</Link>
          <Link href="/tasks?action=send-points" className="fk-btn" data-testid="link-fokus-send-points"><Send className="h-4 w-4" aria-hidden="true" /> {t("fokus.sendPoints")}</Link>
        </div>

        <div className="fk-stats">
          {stats.map((s) => (
            <Link key={s.label} href={s.href} className={`fk-stat fk-stat-${s.tone}`} data-testid={`stat-fokus-${s.tone}`}>
              <span className="fk-stat-dot" aria-hidden="true" />
              <span className="fk-stat-value" aria-hidden={s.error || undefined}>{s.text}</span>
              <span className="fk-stat-label">{s.label}{s.error ? ` · ${t("fokus.countError")}` : ""}</span>
            </Link>
          ))}
        </div>

        <section className="fk-card" aria-labelledby="fk-tasks-title">
          <div className="fk-card-head">
            <h2 id="fk-tasks-title" className="fk-h2">{t("fokus.tasksToday")}</h2>
            <div className="fk-chips" role="group">
              {(["all", "daily", "weekly"] as const).map((f) => (
                <button key={f} type="button" className="fk-chip" aria-pressed={filter === f} onClick={() => setFilter(f)} data-testid={`button-fokus-filter-${f}`}>
                  {t(`fokus.${f}`)}
                </button>
              ))}
            </div>
          </div>
          {tasksQuery.isLoading ? (
            <div className="space-y-2" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="fk-skeleton" />)}</div>
          ) : tasksQuery.isError ? (
            <div className="fk-empty">
              <p>{t("fokus.loadError")}</p>
              <button type="button" className="fk-btn" onClick={() => tasksQuery.refetch()}>{t("fokus.retry")}</button>
            </div>
          ) : visibleTasks.length === 0 ? (
            <p className="fk-empty">{t("fokus.noTasks")}</p>
          ) : (
            <ul className="fk-task-list">
              {visibleTasks.slice(0, 8).map((task) => {
                const assignees = (task.sharedMemberIds ?? []).map((id) => nameById.get(id)?.displayName).filter(Boolean);
                return (
                  <li key={task.id}>
                    <Link href={`/tasks#task-${task.id}`} className="fk-task-row" data-testid={`row-fokus-task-${task.id}`}>
                      <span className="min-w-0 flex-1">
                        <span className="fk-task-title">{task.title}</span>
                        <span className="fk-task-meta">
                          {[assignees.length ? assignees.join(", ") : t("fokus.assignedNone"), recurrenceLabel(task.recurrence)].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <span className="fk-task-points">{t("fokus.points", { count: task.points })}</span>
                      <ChevronRight className="h-4 w-4 opacity-50" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <Link href="/tasks" className="fk-link mt-3 inline-block" data-testid="link-fokus-manage-tasks">{t("fokus.manageTasks")}</Link>
        </section>

        <div className="fk-grid-2">
          <section className="fk-card" aria-labelledby="fk-goal-title">
            <h2 id="fk-goal-title" className="fk-h2">{t("fokus.sharedGoal")}</h2>
            {goal ? (
              <div className="fk-goal">
                <span className="fk-goal-icon"><Mountain className="h-6 w-6" aria-hidden="true" /></span>
                <div className="min-w-0 flex-1">
                  <p className="fk-task-title">{goal.title}</p>
                  <div className="fk-progress" role="progressbar" aria-valuemin={0} aria-valuemax={goal.targetPoints} aria-valuenow={goal.currentPoints}>
                    <span style={{ transform: `scaleX(${Math.min(1, goal.currentPoints / Math.max(1, goal.targetPoints))})` }} />
                  </div>
                  <p className="fk-task-meta">{goal.currentPoints} / {goal.targetPoints} · {Math.round(Math.min(100, (goal.currentPoints / Math.max(1, goal.targetPoints)) * 100))}%</p>
                </div>
              </div>
            ) : <p className="fk-empty">{t("fokus.noGoal")}</p>}
            <Link href="/family-goals" className="fk-link" data-testid="link-fokus-goals">{t("fokus.viewGoals")}</Link>
          </section>

          <section className="fk-card" aria-labelledby="fk-appt-title">
            <h2 id="fk-appt-title" className="fk-h2">{t("fokus.nextAppointments")}</h2>
            {upcoming.length ? (
              <ul className="fk-appts">
                {upcoming.map((a) => (
                  <li key={a.id}>
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    <span className="fk-appt-time">
                      {new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "short" }).format(new Date(`${String(a.dueDate).slice(0, 10)}T12:00:00`))}
                      {a.dueTime ? ` · ${a.dueTime}` : ""}
                    </span>
                    <span className="truncate">{a.title}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="fk-empty">{t("fokus.noAppointments")}</p>}
            <Link href="/calendar" className="fk-link" data-testid="link-fokus-calendar">{t("fokus.allAppointments")}</Link>
          </section>
        </div>

        <section className="fk-card" aria-labelledby="fk-members-title">
          <h2 id="fk-members-title" className="fk-h2">{t("fokus.members")}</h2>
          <ul className="fk-members">
            {members.map((m) => (
              <li key={m.id} className="fk-member" data-testid={`row-fokus-member-${m.id}`}>
                <FokusAvatar name={m.displayName} color={m.color} />
                <span className="min-w-0 flex-1">
                  <span className="fk-task-title">{m.displayName}</span>
                  <span className="fk-task-meta">{m.role === "parent" ? t("fokus.care") : t("fokus.points", { count: m.totalPoints })}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <Link href="/approvals" className="fk-pinbar" data-testid="link-fokus-approvals-page">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span className="font-semibold">{t("fokus.approvalsPage")}</span>
          <span className="flex-1" />
          <span className="fk-link">{t("fokus.openApprovals")}</span>
        </Link>

        <Link href="/tasks#pinboard" className="fk-pinbar" data-testid="link-fokus-pinboard">
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          <span className="font-semibold">{t("fokus.pinboard")}</span>
          <span className="flex-1" />
          <span className="fk-link">{t("fokus.openPinboard")}</span>
        </Link>
      </main>

      <TaskDialog
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        onSubmit={(data) => createTask.mutate(data)}
        isSubmitting={createTask.isPending}
        familyName={member.familyName}
        createdBy={member.id}
        familyMembers={members}
        subscriptionTier={family?.subscriptionTier ?? "free"}
        trialEndsAt={family?.trialEndsAt}
        categoryNames={family?.categoryNames}
      />
      {isRealParent && (
        <SwitchMemberDialog
          open={switchOpen}
          onOpenChange={setSwitchOpen}
          members={members}
          currentMember={member}
          familyData={family}
          onSwitch={(params) => switchMember.mutate(params)}
          isSubmitting={switchMember.isPending}
        />
      )}
    </div>
  );
}
