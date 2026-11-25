import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { Task } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { trackEvent } from "@/lib/analytics";
import { clearPhotoUsed } from "@/lib/cameraUtils";

const normalizeTaskPayload = (data: any) => ({
  ...data,
  dueDate: data.dueDate && data.dueDate.trim() !== "" ? data.dueDate : null,
  dueTime: data.dueDate && data.dueTime ? data.dueTime : null,
  durationMinutes: data.dueDate && data.durationMinutes ? data.durationMinutes : null,
});

/**
 * Optimistic patch for the current member, identical to the parent dashboard:
 * partial daily progress stays open; final submissions become "pending" when
 * approval (or a team) is involved. Server response always wins.
 */
export function applyOptimisticCompletion(old: Task[] | undefined, taskId: string, memberId: string | undefined) {
  if (!old) return old;
  return old.map((t) => {
    if (t.id !== taskId) return t;
    const dailyTarget = (t as any).dailyTarget || 1;
    const nextDailyProgress = Math.min(((t as any).dailyProgress || 0) + 1, dailyTarget);
    const updateAssignedMemberProgress = (completions: any[] | undefined) =>
      completions?.map((completion) =>
        completion.memberId === memberId
          ? {
              ...completion,
              dailyProgress: Math.min((completion.dailyProgress || 0) + 1, dailyTarget),
              ...(nextDailyProgress >= dailyTarget
                ? { hasCompleted: true, status: (t as any).requiresApproval ? "pending" : "approved" }
                : {}),
            }
          : completion);
    if (dailyTarget > 1 && nextDailyProgress < dailyTarget) {
      return {
        ...t,
        dailyProgress: nextDailyProgress,
        memberHasCompleted: false,
        memberCompletionStatus: null,
        assignedMemberCompletions: updateAssignedMemberProgress((t as any).assignedMemberCompletions),
        sharedMemberCompletions: updateAssignedMemberProgress((t as any).sharedMemberCompletions),
      } as unknown as Task;
    }
    const needsApproval = (t as any).requiresApproval || (t as any).isSharedTask;
    const markCurrentMemberPending = (completions: any[] | undefined) =>
      completions?.map((completion) =>
        completion.memberId === memberId
          ? {
              ...completion,
              ...(dailyTarget > 1 ? { dailyProgress: Math.min((completion.dailyProgress || 0) + 1, dailyTarget) } : {}),
              hasCompleted: true,
              status: "pending",
            }
          : completion);
    return {
      ...t,
      dailyProgress: dailyTarget > 1 ? nextDailyProgress : (t as any).dailyProgress,
      memberHasCompleted: true,
      ...(needsApproval ? {
        memberCompletionStatus: "pending",
        assignedMemberCompletions: markCurrentMemberPending((t as any).assignedMemberCompletions),
        sharedMemberCompletions: markCurrentMemberPending((t as any).sharedMemberCompletions),
      } : {
        assignedMemberCompletions: updateAssignedMemberProgress((t as any).assignedMemberCompletions),
        sharedMemberCompletions: updateAssignedMemberProgress((t as any).sharedMemberCompletions),
      }),
    } as unknown as Task;
  });
}

/**
 * Task/reward/points mutations for the Fokus care screens. Same endpoints,
 * payloads and cache invalidation as the parent dashboard (dashboard.tsx);
 * only the celebration presentation differs (a calm toast).
 */
export function useFokusTaskActions(opts: { memberId?: string; memberRole?: string; onCompleted?: () => void; onSaved?: () => void; onRewardSaved?: () => void; onPointsSent?: () => void }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const fail = (title: string) => (error: any) => toast({ variant: "destructive", title, description: error?.message });

  const complete = useMutation({
    mutationFn: async ({ taskId, proofPhotoUrl }: { taskId: string; proofPhotoUrl?: string }) =>
      (await apiRequest("POST", `/api/tasks/${taskId}/complete`, { proofPhotoUrl })).json(),
    onMutate: async ({ taskId }) => {
      await queryClient.cancelQueries({ queryKey: ["/api/tasks"] });
      const previousTasks = queryClient.getQueryData<Task[]>(["/api/tasks"]);
      queryClient.setQueryData<Task[]>(["/api/tasks"], (old) => applyOptimisticCompletion(old, taskId, opts.memberId));
      return { previousTasks };
    },
    onError: (error: any, _vars, context: any) => {
      if (context?.previousTasks) queryClient.setQueryData(["/api/tasks"], context.previousTasks);
      const code = error?.data?.code;
      const title = code === "TASK_NOT_YET_AVAILABLE" ? t("tasks.dueDateNotYetTooltip")
        : code === "TASK_DEADLINE_EXPIRED" ? t("tasks.dueDateExpiredTooltip") : t("toast.error");
      toast({ variant: "destructive", title, description: error?.message || t("toast.taskError") });
    },
    onSuccess: (data: any, variables) => {
      trackEvent("task_completed", {
        actor_role: opts.memberRole || "parent",
        auto_approved: data.autoApproved === true,
        partial: data.partial === true,
        proof_attached: Boolean(variables.proofPhotoUrl),
      });
      clearPhotoUsed();
      opts.onCompleted?.();
      if (data.partial) {
        queryClient.setQueryData<Task[]>(["/api/tasks"], (old) => old?.map((task) => task.id === variables.taskId
          ? { ...task, dailyProgress: data.dailyProgress, dailyTarget: data.dailyTarget, memberHasCompleted: false, memberCompletionStatus: null } as unknown as Task
          : task));
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"], refetchType: "active" });
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"], refetchType: "active" });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"], refetchType: "active" });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"], refetchType: "active" });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks/completions/pending"], refetchType: "active" });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks/pending-count"], refetchType: "active" });
      toast({ title: data.autoApproved ? t("fokus.m.doneToast") : t("fokus.m.submittedToast") });
    },
  });

  const invalidateTasks = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
    queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
  };

  const create = useMutation({
    mutationFn: async (data: any) => apiRequest("POST", "/api/tasks", normalizeTaskPayload(data)),
    onSuccess: () => { invalidateTasks(); queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] }); opts.onSaved?.(); },
    onError: fail(t("common.error")),
  });
  const update = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => apiRequest("PUT", `/api/tasks/${id}`, normalizeTaskPayload(data)),
    onSuccess: () => { invalidateTasks(); opts.onSaved?.(); },
    onError: fail(t("common.error")),
  });
  const remove = useMutation({
    mutationFn: async (taskId: string) => apiRequest("DELETE", `/api/tasks/${taskId}`, {}),
    onMutate: async (taskId: string) => {
      await queryClient.cancelQueries({ queryKey: ["/api/tasks"] });
      const previousTasks = queryClient.getQueryData(["/api/tasks"]);
      queryClient.setQueryData(["/api/tasks"], (old: any[]) => Array.isArray(old) ? old.filter((x: any) => x.id !== taskId) : old);
      return { previousTasks };
    },
    onSuccess: invalidateTasks,
    onError: (error: any, _id, context: any) => {
      if (context?.previousTasks) queryClient.setQueryData(["/api/tasks"], context.previousTasks);
      toast({ variant: "destructive", title: t("toast.failedDelete"), description: error?.message || t("toast.couldNotDeleteTask") });
    },
  });
  const createReward = useMutation({
    mutationFn: async (data: any) => apiRequest("POST", "/api/rewards", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/rewards"] }); opts.onRewardSaved?.(); },
    onError: fail(t("common.error")),
  });
  const awardPoints = useMutation({
    mutationFn: async ({ memberIds, points, operationId }: { memberIds: string[]; points: number; operationId: string }) =>
      apiRequest("POST", "/api/family/award-points", { memberIds, points, operationId }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/family-members"] }); opts.onPointsSent?.(); },
    onError: (error: any) => toast({
      variant: "destructive",
      title: t("dashboard.pointsSendFailed", "Fehler"),
      description: error?.message || t("dashboard.pointsSendFailedDesc", "Punkte konnten nicht gesendet werden."),
    }),
  });

  return { complete, create, update, remove, createReward, awardPoints };
}
