import { useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Gift, Plus, Send } from "lucide-react";
import type { Task } from "@shared/schema";
import { TaskCard } from "@/components/task-card";
import { Pinboard } from "@/components/pinboard";
import { FokusCareFrame, useFokusCare } from "./fokus-care-frame";
import { FokusMemberDay, type FokusDayFilter } from "./fokus-member-day";
import { parseFokusMemberView } from "./fokus-member-nav";
import { matchesFokusListFilter } from "./fokus-task-list";
import { groupCareDayTasks } from "./fokus-care-day-tasks";
import { FokusCareRewardsContent, FokusCareCommunityContent } from "./fokus-care-sections";
import { FokusCareTasks } from "./fokus-care-tasks";

/** Same four content areas as the child board, with parent-owned actions. */
export function FokusCareOverview() {
  const { t } = useTranslation();
  const view = parseFokusMemberView(useSearch());
  if (view === "tasks") return <FokusCareTasks />;
  return (
    <FokusCareFrame testId="fokus-care-overview" title={t(view === "day" ? "fokus.m.navDay" : view === "rewards" ? "fokus.m.navRewards" : "fokus.m.navCommunity")}>
      {view === "day" ? <FokusCareDay /> : view === "rewards" ? <FokusCareRewardsContent /> : <FokusCareCommunityContent />}
    </FokusCareFrame>
  );
}

function FokusCareDay() {
  const { t, i18n } = useTranslation();
  const care = useFokusCare();
  const { member, family } = care;
  const [filter, setFilter] = useState<FokusDayFilter>("all");
  const tasksQuery = useQuery<Task[]>({ queryKey: ["/api/tasks"], refetchInterval: 30_000 });
  const { data: appointments = [] } = useQuery<Task[]>({ queryKey: ["/api/appointments"] });
  const pendingTasks = useQuery<{ count: number }>({ queryKey: ["/api/tasks/pending-count"], refetchInterval: 30_000 });
  const pendingRewards = useQuery<{ count: number }>({ queryKey: ["/api/reward-redemptions/pending-count"], refetchInterval: 30_000 });
  const groups = useMemo(() => groupCareDayTasks(tasksQuery.data ?? []), [tasksQuery.data]);
  const familyToday = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-CA", { timeZone: family?.timezone || "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    } catch {
      return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    }
  }, [family?.timezone]);
  const upcoming = useMemo(() => [...appointments]
    .filter(a => a.dueDate && String(a.dueDate).slice(0, 10) >= familyToday)
    .sort((a, b) => `${a.dueDate}${a.dueTime ?? ""}`.localeCompare(`${b.dueDate}${b.dueTime ?? ""}`))
    .slice(0, 3), [appointments, familyToday]);
  const byFilter = (tasks: Task[]) => tasks.filter(task => matchesFokusListFilter(task, filter));
  const count = (query: { isLoading: boolean; isError: boolean; data?: { count: number } }) =>
    query.isError ? "!" : query.isLoading || !query.data ? "–" : String(query.data.count);

  return (
    <>
      <div className="fk-card fk-care-day-header" data-testid="fokus-care-day-header">
        <div className="fk-care-day-greeting">
          <div>
            <h2 className="fk-h2">{t("fokus.hello", { name: member.displayName })}</h2>
            <p className="fk-muted">{t("fokus.dayAtGlance")}</p>
          </div>
          <div className="fk-care-day-points">
            <strong data-testid="fokus-care-points">{member.totalPoints?.toLocaleString(i18n.language)}</strong>
            <span>{t("fokus.available")}</span>
          </div>
        </div>
        <div className="fk-actions">
          <button type="button" className="fk-btn fk-btn-primary" onClick={care.openNewTask} data-testid="button-fokus-add-task"><Plus className="h-4 w-4" aria-hidden="true" />{t("fokus.addTask")}</button>
          <button type="button" className="fk-btn" onClick={care.openAddReward} data-testid="link-fokus-add-reward"><Gift className="h-4 w-4" aria-hidden="true" />{t("fokus.addReward")}</button>
          <button type="button" className="fk-btn" onClick={care.openSendPoints} data-testid="link-fokus-send-points"><Send className="h-4 w-4" aria-hidden="true" />{t("fokus.sendPoints")}</button>
        </div>
        <div className="fk-care-day-decisions">
          <Link href="/approvals" className="fk-pinbar" data-testid="link-fokus-approvals-page">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>{t("fokus.approvals")}</span><span className="fk-count">{count(pendingTasks)}</span>
          </Link>
          <Link href="/rewards-board" className="fk-pinbar" data-testid="link-fokus-redemption-approvals">
            <Gift className="h-4 w-4" aria-hidden="true" />
            <span>{t("fokus.redemptionsOpen")}</span><span className="fk-count">{count(pendingRewards)}</span>
          </Link>
        </div>
      </div>
      <FokusMemberDay
        openTasks={byFilter(groups.open)}
        pendingTasks={byFilter(groups.pending)}
        approvedTasks={byFilter(groups.approved)}
        filter={filter}
        onFilterChange={setFilter}
        appointments={upcoming}
        todayKey={familyToday}
        loading={tasksQuery.isLoading}
        error={tasksQuery.isError}
        onRetry={() => tasksQuery.refetch()}
        pinboard={<Pinboard currentMemberId={member.id} />}
        renderRow={task => (
          <TaskCard
            task={task as any} variant="fokus-row" showAssignee assigneeText={care.assigneeText(task)}
            currentMemberId={member.id} onComplete={() => care.completeTask(task)}
            isCompleting={care.completingTaskId === task.id} onClick={care.openEditTask} onDelete={care.requestDelete}
          />
        )}
      />
    </>
  );
}
