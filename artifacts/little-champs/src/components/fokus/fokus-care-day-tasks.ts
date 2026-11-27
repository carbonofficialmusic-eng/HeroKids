import type { Task } from "@shared/schema";

type Completion = { status?: string | null; hasCompleted?: boolean };
export type CareDayTask = Task & {
  assignedMemberCompletions?: Completion[];
  sharedMemberCompletions?: Completion[];
  completions?: Completion[];
  memberHasCompleted?: boolean;
  memberCompletionStatus?: string | null;
};

/** Match the existing parent row's aggregate status, not one child's state. */
export function careDayTaskState(task: CareDayTask): "open" | "pending" | "approved" {
  const assigned = task.assignedMemberCompletions?.length
    ? task.assignedMemberCompletions : task.sharedMemberCompletions;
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

export function groupCareDayTasks(tasks: CareDayTask[]) {
  const current = tasks.filter(task => !task.dueDate && (
    task.status === "active" || (task.status as string) === "pending_approval"
    || (task.status === "completed" && task.nextAvailableDate != null)
  ));
  return {
    open: current.filter(task => careDayTaskState(task) === "open"),
    pending: current.filter(task => careDayTaskState(task) === "pending"),
    approved: current.filter(task => careDayTaskState(task) === "approved"),
  };
}
