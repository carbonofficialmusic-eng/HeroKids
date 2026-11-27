import { useMemo, useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import type { Task } from "@shared/schema";
import { isFixedAppointment, sortFixedAppointments } from "@shared/due-date-policy";
import { TaskCard } from "@/components/task-card";
import { FokusCareFrame, useFokusCare } from "./fokus-care-frame";
import { FokusTaskList, matchesFokusListFilter, type FokusListFilter, type FokusListSection } from "./fokus-task-list";

/**
 * Full, current task list for the care team ("Aufgaben verwalten").
 * Same rows as the overview; no today-only or count truncation.
 */
export function FokusCareTasks() {
  const { t } = useTranslation();
  return (
    <FokusCareFrame testId="fokus-care-tasks" title={t("fokus.tasksRoutines")} subtitle={t("fokus.m.careTasksIntro")}>
      <FokusCareTasksBody />
    </FokusCareFrame>
  );
}

/** Tasks the classic dashboard treats as current, plus ones waiting for approval. */
export function selectCurrentCareTasks(tasks: Task[], appointments: Task[]) {
  const current = tasks.filter((task) =>
    task.status === "active"
    || (task.status as string) === "pending_approval"
    || (task.status === "completed" && task.nextAvailableDate !== null));
  const appts = sortFixedAppointments(
    [...appointments.map((a) => tasks.find((task) => task.id === a.id) || a), ...current.filter(isFixedAppointment)]
      .filter((task, i, all) => all.findIndex((x) => x.id === task.id) === i)
      // Unlike the upcoming-only home preview, management must also show
      // overdue active appointments. Each row retains its due-window guards.
      .filter((task) => task.status === "active" && isFixedAppointment(task)),
  );
  const rest = current.filter((task) => !isFixedAppointment(task));
  return {
    appointments: appts,
    important: rest.filter((task) => (task as any).isImportant),
    regular: rest.filter((task) => !(task as any).isImportant).sort((a, b) => {
      const da = a.dueDate ? String(a.dueDate) : "9999";
      const db = b.dueDate ? String(b.dueDate) : "9999";
      return da === db ? a.title.localeCompare(b.title) : da.localeCompare(db);
    }),
  };
}

function FokusCareTasksBody() {
  const { t } = useTranslation();
  const care = useFokusCare();
  const [filter, setFilter] = useState<FokusListFilter>("all");
  const tasksQuery = useQuery<Task[]>({ queryKey: ["/api/tasks"], refetchInterval: 30_000 });
  const pendingTasks = useQuery<{ count: number }>({ queryKey: ["/api/tasks/pending-count"], refetchInterval: 30_000 });
  const pendingCount = pendingTasks.isError ? "!" : pendingTasks.isLoading || !pendingTasks.data ? "–" : String(pendingTasks.data.count);
  const { data: appointments = [] } = useQuery<Task[]>({ queryKey: ["/api/appointments"] });
  const groups = useMemo(() => selectCurrentCareTasks(tasksQuery.data ?? [], appointments), [tasksQuery.data, appointments]);
  const by = (list: Task[]) => list.filter((task) => matchesFokusListFilter(task, filter));
  const sections: FokusListSection<Task>[] = [
    { id: "appointments", title: t("fokus.m.sectionAppointments"), tasks: by(groups.appointments) },
    { id: "important", title: t("fokus.m.sectionImportant"), tasks: by(groups.important) },
    { id: "tasks", title: t("fokus.m.sectionTasks"), tasks: by(groups.regular) },
  ];

  return (
    <FokusTaskList
      title={t("fokus.m.allTasksTitle")}
      cardClassName="fk-card fk-care-task-card"
      testId="fokus-care-task-list"
      sections={sections}
      filter={filter}
      onFilterChange={setFilter}
      loading={tasksQuery.isLoading}
      error={tasksQuery.isError}
      onRetry={() => tasksQuery.refetch()}
      headerActions={(<>
        <button type="button" className="fk-btn fk-btn-primary" onClick={care.openNewTask} data-testid="button-fokus-tasks-add">
          <Plus className="h-4 w-4" aria-hidden="true" /> {t("fokus.addTask")}
        </button>
        <Link href="/approvals" className="fk-btn" data-testid="link-fokus-tasks-approvals">
          {t("fokus.approvals")}<span className="fk-count" aria-live="polite" data-testid="fokus-tasks-approvals-count">{pendingCount}</span>
        </Link>
      </>)}
      renderRow={(task) => (
        <TaskCard
          task={task as any}
          variant="fokus-row"
          showAssignee
          assigneeText={care.assigneeText(task)}
          currentMemberId={care.member.id}
          onComplete={() => care.completeTask(task)}
          isCompleting={care.completingTaskId === task.id}
          onClick={care.openEditTask}
          onDelete={care.requestDelete}
        />
      )}
    />
  );
}
