import { useMemo, useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { CalendarDays, CheckCircle2, MessageSquare, Mountain, Plus, Send } from "lucide-react";
import type { Task, FamilyGoal } from "@shared/schema";
import { TaskCard } from "@/components/task-card";
import { Pinboard } from "@/components/pinboard";
import { FokusAvatar } from "./fokus-avatar";
import { FokusCareFrame, useFokusCare } from "./fokus-care-frame";

type Filter = "all" | "daily" | "weekly";

/** Fokus care overview (replaces the parent dashboard presentation only). Real data, existing endpoints. */
export function FokusCareOverview() {
  return (
    <FokusCareFrame testId="fokus-care-overview">
      <FokusCareOverviewBody />
    </FokusCareFrame>
  );
}

function FokusCareOverviewBody() {
  const { t, i18n } = useTranslation();
  const care = useFokusCare();
  const { member, members, family } = care;
  const [filter, setFilter] = useState<Filter>("all");
  const tasksQuery = useQuery<Task[]>({ queryKey: ["/api/tasks"], refetchInterval: 30_000 });
  const { data: appointments = [] } = useQuery<Task[]>({ queryKey: ["/api/appointments"] });
  const { data: goals = [] } = useQuery<FamilyGoal[]>({ queryKey: ["/api/family-goals"] });
  const pendingTasksQuery = useQuery<{ count: number }>({ queryKey: ["/api/tasks/pending-count"] });
  const pendingRedemptionsQuery = useQuery<{ count: number }>({ queryKey: ["/api/reward-redemptions/pending-count"] });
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

  // Never show a fabricated zero: loading shows a placeholder, errors say so.
  const countOf = (q: { isLoading: boolean; isError: boolean; data?: { count: number } }) =>
    q.isError ? { text: "!", error: true } : q.isLoading || !q.data ? { text: "–", error: false } : { text: String(q.data.count), error: false };
  const stats = [
    { label: t("fokus.open"), ...countOf({ isLoading: tasksQuery.isLoading, isError: tasksQuery.isError, data: tasksQuery.data ? { count: activeTasks.length } : undefined }), tone: "neutral", href: "/tasks" },
    { label: t("fokus.toApprove"), ...countOf(pendingTasksQuery), tone: "amber", href: "/approvals" },
    { label: t("fokus.redemptionsOpen"), ...countOf(pendingRedemptionsQuery), tone: "green", href: "/rewards-board" },
  ];

  return (
    <>
        <div className="fk-actions">
          <button type="button" className="fk-btn fk-btn-primary" onClick={care.openNewTask} data-testid="button-fokus-add-task">
            <Plus className="h-4 w-4" aria-hidden="true" /> {t("fokus.addTask")}
          </button>
          <button type="button" className="fk-btn" onClick={care.openAddReward} data-testid="link-fokus-add-reward"><Plus className="h-4 w-4" aria-hidden="true" /> {t("fokus.addReward")}</button>
          <button type="button" className="fk-btn" onClick={care.openSendPoints} data-testid="link-fokus-send-points"><Send className="h-4 w-4" aria-hidden="true" /> {t("fokus.sendPoints")}</button>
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
            <div className="fk-rows" data-testid="fokus-care-task-rows">
              {visibleTasks.slice(0, 8).map((task) => (
                <div key={task.id} data-testid={`row-fokus-task-${task.id}`}>
                  <TaskCard
                    task={task as any}
                    variant="fokus-row"
                    showAssignee
                    assigneeText={care.assigneeText(task)}
                    currentMemberId={member.id}
                    onComplete={() => care.completeTask(task)}
                    isCompleting={care.completingTaskId === task.id}
                    onClick={care.openEditTask}
                    onDelete={care.requestDelete}
                  />
                </div>
              ))}
            </div>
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

        <section className="fk-card" id="pinboard" aria-labelledby="fk-pinboard-title" data-testid="fokus-care-pinboard">
          <h2 id="fk-pinboard-title" className="fk-h2 flex items-center gap-2"><MessageSquare className="h-4 w-4" aria-hidden="true" /> {t("fokus.pinboard")}</h2>
          <Pinboard currentMemberId={member.id} />
        </section>
    </>
  );
}
