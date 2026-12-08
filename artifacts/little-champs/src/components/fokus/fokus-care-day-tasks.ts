import type { Task } from "@shared/schema";

type Completion = {
  memberId?: string;
  status?: string | null;
  hasCompleted?: boolean;
  dailyProgress?: number;
};
export type CareDayTask = Task & {
  assignedMemberCompletions?: Completion[];
  sharedMemberCompletions?: Completion[];
  completions?: Completion[];
  memberHasCompleted?: boolean;
  memberCompletionStatus?: string | null;
  dailyTarget?: number | null;
};

/** Match the existing parent row's aggregate status, while keeping the current
 *  parent's own open assignment actionable in "Open" even if others are pending. */
export function careDayTaskState(task: CareDayTask, currentMemberId?: string): "open" | "pending" | "approved" {
  const assigned = task.assignedMemberCompletions?.length
    ? task.assignedMemberCompletions : task.sharedMemberCompletions;
  if (currentMemberId && assigned?.length) {
    const own = assigned.find(member => member.memberId === currentMemberId);
    if (own && !own.hasCompleted) {
      const target = task.dailyTarget || 1;
      const ownRemainingDaily = task.recurrence === "daily" && target > 1 && (own.dailyProgress ?? 0) < target;
      if (own.status !== "pending" || ownRemainingDaily) return "open";
    }
  }
  const progress = assigned?.length ? assigned : task.completions;
  const pending = progress?.length
    ? progress.some(member => member.status === "pending")
    : task.memberCompletionStatus === "pending" || (task.status as string) === "pending_approval";
  if (pending) return "pending";
  const approved = assigned?.length
    ? assigned.every(member => member.hasCompleted)
    : task.status === "completed" || task.memberHasCompleted;
  return approved ? "approved" : "open";
}

export function groupCareDayTasks(tasks: CareDayTask[], currentMemberId?: string) {
  const current = tasks.filter(task => !task.dueDate && (
    task.status === "active" || (task.status as string) === "pending_approval"
    || (task.status === "completed" && task.nextAvailableDate != null)
  ));
  return {
    open: current.filter(task => careDayTaskState(task, currentMemberId) === "open"),
    pending: current.filter(task => careDayTaskState(task, currentMemberId) === "pending"),
    approved: current.filter(task => careDayTaskState(task, currentMemberId) === "approved"),
  };
}
