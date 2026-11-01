import { useTranslation } from "react-i18next";

export interface DailyTaskContributor {
  memberId: string;
  memberName: string;
  executions: number;
  points: number | null;
}

export interface DailyContributorTask {
  id: string;
  recurrence: string;
  dailyTarget?: number | null;
  isShoppingList?: boolean;
  isSharedTask?: boolean;
  sharedMemberIds?: string[] | null;
  assignedTo?: string | null;
  assignedMemberCompletions?: unknown[];
  sharedMemberCompletions?: unknown[];
  dailyContributors?: DailyTaskContributor[];
}

export function DailyTaskContributors({ task, compact = false }: {
  task: DailyContributorTask;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  if (task.recurrence !== "daily" || (task.dailyTarget || 1) <= 1
    || task.isShoppingList || task.assignedTo
    || task.assignedMemberCompletions?.length || task.sharedMemberCompletions?.length
    || (task.isSharedTask && task.sharedMemberIds?.length)
    || !task.dailyContributors?.length) return null;
  return (
    <div className={`mt-2 space-y-1 text-left ${compact ? "text-xs" : "text-sm"}`}
      data-testid={`daily-contributors-${task.id}`}>
      {task.dailyContributors.map(person => (
        <div key={person.memberId} className="flex min-w-0 flex-wrap items-baseline gap-x-1.5"
          data-testid={`daily-contributor-${task.id}-${person.memberId}`}>
          <span className="font-semibold break-words">{person.memberName}</span>
          <span className="text-muted-foreground">
            · {person.executions}/{task.dailyTarget}
            {person.points !== null ? ` · ${person.points} ${t("tasks.points")}` : ""}
          </span>
        </div>
      ))}
      {task.dailyContributors.some(person => person.points === null) && (
        <p className="text-xs text-muted-foreground">{t("tasks.contributorPointsAfterCompletion")}</p>
      )}
    </div>
  );
}
