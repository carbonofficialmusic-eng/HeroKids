import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Camera, CheckCircle, Zap, Star, Users, Lock, Calendar, CalendarDays, Clock, Moon, Info, ShoppingCart, Square, CheckSquare, ChevronDown, RefreshCw } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Task, FamilyMember, ShoppingListItem } from "@shared/schema";
import { getAvatarUrl } from "@/lib/skins";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { format, isToday, isTomorrow, isPast, differenceInCalendarDays, parse, type Locale } from "date-fns";
import { de, enUS, fr, es, ja, ko, sv, zhCN } from "date-fns/locale";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest, getDevHeaders } from "@/lib/queryClient";
import { canRetryRejectedTeamContribution } from "@shared/task-mode";
import { getDueDateWindow, getLocalDateKey } from "@shared/due-date-policy";
import { DailyProgressBadge } from "@/components/daily-progress-badge";
import { formatAppointmentTime } from "@/lib/appointment-time";
import { visibleTaskParticipants } from "@/lib/task-participants";
import { TaskParticipantToggle } from "@/components/task-participant-toggle";
import { CompactTaskParticipantNames } from "@/components/compact-task-participant-names";
import { getParentTaskRejection } from "@/lib/parent-task-rejection";
import { ParentTaskRejectionNotice } from "@/components/parent-task-rejection-notice";
import { DailyTaskContributors, type DailyTaskContributor } from "@/components/daily-task-contributors";
import { ListChecks as FokusTaskIcon, Pencil, Trash2 } from "lucide-react";
import { FokusTaskRow, type FokusRowState } from "@/components/fokus/fokus-task-row";
import { useFokus } from "@/hooks/use-fokus";
import { FokusParticipants } from "@/components/fokus/fokus-participants";


interface TaskCardProps {
  task: Task & {
    dailyContributors?: DailyTaskContributor[];
    remainingSlots?: number | null;
    memberHasCompleted?: boolean;
    memberCompletionStatus?: "pending" | "approved" | "rejected" | null;
    memberNextAvailableDate?: Date | string | null;
    completions?: Array<{
      id: string;
      memberId: string;
      memberDisplayName: string;
      memberAvatarUrl: string | null;
      memberActiveSkinId: string | null;
      memberUseCustomAvatar: boolean;
      memberColor: string;
      status: "pending" | "approved" | "rejected";
      completedAt: Date | null;
    }>;
    sharedMemberCompletions?: Array<{
      memberId: string;
      displayName: string;
      avatarUrl: string | null;
      activeSkinId: string | null;
      useCustomAvatar: boolean;
      color: string;
      hasCompleted: boolean;
      status?: "pending" | "approved" | "rejected" | null;
      dailyProgress?: number;
    }>;
    assignedMemberCompletions?: Array<{
      memberId: string;
      displayName: string;
      avatarUrl: string | null;
      activeSkinId: string | null;
      useCustomAvatar: boolean;
      color: string;
      hasCompleted: boolean; // true only when approved
      hasSubmitted: boolean; // true when pending or approved (for UI graying)
      status: "pending" | "approved" | "rejected" | null;
      dailyProgress?: number;
    }>;
  };
  assignedTo?: FamilyMember;
  onComplete?: (taskId: string) => void;
  isCompleting?: boolean;
  showAssignee?: boolean;
  onClick?: (task: Task) => void;
  currentMemberId?: string;
  compact?: boolean;
  /** "fokus-row": compact Fokus list row. All guards below still apply. */
  variant?: "default" | "fokus-row";
  /** Fokus row only: delete action (caller confirms). */
  onDelete?: (task: Task) => void;
  /** Fokus row only: assignee names shown in the meta line. */
  assigneeText?: string;
}

function ShoppingListSection({ taskId, onClick, expanded: controlledExpanded, onToggle }: { taskId: string | number; onClick?: (e: React.MouseEvent) => void; expanded?: boolean; onToggle?: () => void; }) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [internalExpanded, setInternalExpanded] = useState(false);
  const expanded = controlledExpanded !== undefined ? controlledExpanded : internalExpanded;
  const toggle = onToggle ?? (() => setInternalExpanded((v: boolean) => !v));

  const { data: items = [] } = useQuery<any[]>({
    queryKey: ["/api/tasks", taskId, "shopping-items"],
    queryFn: async () => {
      const res = await fetch(`/api/tasks/${taskId}/shopping-items`, { headers: getDevHeaders() });
      if (!res.ok) throw new Error("Failed to fetch shopping items");
      return res.json();
    },
    staleTime: 15000,
  });

  const toggleMutation = useMutation({
    mutationFn: async (itemId: number) => {
      const res = await apiRequest("PATCH", `/api/shopping-items/${itemId}/toggle`);
      return res.json();
    },
    onMutate: async (itemId: number) => {
      await queryClient.cancelQueries({ queryKey: ["/api/tasks", taskId, "shopping-items"] });
      const previous = queryClient.getQueryData<any[]>(["/api/tasks", taskId, "shopping-items"]);
      queryClient.setQueryData(["/api/tasks", taskId, "shopping-items"], (old: any[] = []) =>
        old.map((item) =>
          item.id === itemId
            ? { ...item, completedAt: item.completedAt ? null : new Date().toISOString() }
            : item
        )
      );
      return { previous };
    },
    onError: (_err: any, _itemId: any, context: any) => {
      if (context?.previous) {
        queryClient.setQueryData(["/api/tasks", taskId, "shopping-items"], context.previous);
      }
    },
    onSuccess: () => {
      queryClient.refetchQueries({ queryKey: ["/api/tasks", taskId, "shopping-items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
    },
  });

  if (items.length === 0) return null;

  const doneCount = items.filter((it: any) => it.completedAt !== null).length;

  return (
    <div
      className="mt-3"
      onClick={(e) => { e.stopPropagation(); onClick?.(e); }}
      data-testid={`shopping-list-${taskId}`}
    >
      {/* Collapsible header — always visible */}
      <button
        type="button"
        className="flex items-center gap-1.5 w-full text-left mb-2 group"
        onClick={(e) => { e.stopPropagation(); toggle(); }}
        data-testid={`shopping-list-toggle-${taskId}`}
      >
        <ShoppingCart className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-xs font-medium text-muted-foreground flex-1">
          {doneCount}/{items.length} {t("tasks.shoppingItemsDone", { defaultValue: "Artikel erledigt" })}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>

      {expanded && (
        <div className="space-y-1.5">
          {items.map((item: any) => {
            const isDone = item.completedAt !== null;
            return (
              <div
                key={item.id}
                className={`flex items-center gap-2 rounded-md px-2 py-1.5 cursor-pointer transition-colors ${isDone ? "bg-green-500/10" : "bg-muted/30 hover-elevate"}`}
                onClick={(e) => { e.stopPropagation(); if (!toggleMutation.isPending) toggleMutation.mutate(item.id); }}
                data-testid={`shopping-item-${item.id}`}
              >
                {isDone
                  ? <CheckSquare className="h-4 w-4 text-green-500 flex-shrink-0" />
                  : <Square className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                }
                <span className={`text-sm flex-1 min-w-0 ${isDone ? "line-through text-muted-foreground" : ""}`}>
                  {item.text}
                </span>
                {isDone && item.completedByMemberName && (
                  <span
                    className="text-xs font-medium px-1.5 py-0.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: item.completedByMemberColor ? `${item.completedByMemberColor}30` : undefined,
                      color: item.completedByMemberColor ?? undefined,
                    }}
                  >
                    {item.completedByMemberName}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function TaskCard({
  task,
  assignedTo,
  onComplete,
  isCompleting = false,
  showAssignee = true,
  onClick,
  currentMemberId,
  compact = false,
  variant = "default",
  onDelete,
  assigneeText,
}: TaskCardProps) {
  const { active: fokusActive } = useFokus();
  const { t, i18n } = useTranslation();
  const [shoppingListExpanded, setShoppingListExpanded] = useState(false);
  const [expandedParticipantsFor, setExpandedParticipantsFor] = useState<string | null>(null);
  const participantContext = `${task.id}:${currentMemberId || ""}`;
  const participantsExpanded = expandedParticipantsFor === participantContext;
  const toggleParticipants = () => setExpandedParticipantsFor(
    participantsExpanded ? null : participantContext,
  );
  
  // Get locale for date formatting
  const getDateLocale = () => {
    const localeMap: Record<string, Locale> = {
      de, en: enUS, fr, es, ja, ko, sv, zh: zhCN
    };
    return localeMap[i18n.language] || enUS;
  };

  const getScheduledDateText = (date: Date) => {
    const relativeFormatter = new Intl.RelativeTimeFormat(i18n.language, { numeric: "auto" });
    const capitalize = (value: string) => value.charAt(0).toLocaleUpperCase(i18n.language) + value.slice(1);
    if (isToday(date)) return capitalize(relativeFormatter.format(0, "day"));
    if (isTomorrow(date)) return capitalize(relativeFormatter.format(1, "day"));
    const daysUntil = differenceInCalendarDays(date, new Date());
    if (daysUntil > 1 && daysUntil <= 7) {
      return format(date, "EEEE", { locale: getDateLocale() });
    }
    return format(date, "d. MMMM", { locale: getDateLocale() });
  };

  const getRecurringAvailabilityText = () => {
    if (!effectiveNextAvailableDate || !isUnavailable) return null;
    const nextDate = new Date(effectiveNextAvailableDate);
    const daysUntil = Math.max(0, differenceInCalendarDays(nextDate, new Date()));
    const relativeFormatter = new Intl.RelativeTimeFormat(i18n.language, { numeric: "auto" });
    const dateText = daysUntil <= 7
      ? relativeFormatter.format(daysUntil, "day")
      : format(nextDate, "d. MMMM", { locale: getDateLocale() });
    const capitalizedDate = dateText.charAt(0).toLocaleUpperCase(i18n.language) + dateText.slice(1);
    return `${t("tasks.availableAgainLabel")}: ${capitalizedDate}`;
  };
  
  const currentMemberProgress = task.assignedMemberCompletions?.find(
    member => member.memberId === currentMemberId,
  ) || task.sharedMemberCompletions?.find(
    member => member.memberId === currentMemberId,
  );
  const currentMemberStatus = currentMemberProgress?.status ?? task.memberCompletionStatus;
  const canRetryRejectedTeam = canRetryRejectedTeamContribution({
    isTeamTask: task.isSharedTask,
    memberStatus: currentMemberStatus,
    nextAvailableDate: task.nextAvailableDate,
  });

  // A rejected team member may retry inside the still-locked shared period.
  // Pending/approved teammates remain unavailable until the next period.
  const effectiveNextAvailableDate = task.memberNextAvailableDate || task.nextAvailableDate;
  const isUnavailable = !!(
    effectiveNextAvailableDate
    && new Date(effectiveNextAvailableDate) > new Date()
    && !canRetryRejectedTeam
  );
  
  // Check if this is a weekdays-only task that's unavailable on weekends (Sat=6, Sun=0)
  const todayDow = new Date().getDay();
  const isWeekendUnavailable = task.recurrence === 'weekdays' && (todayDow === 0 || todayDow === 6) && !isUnavailable;
  
  // Check if this member has already completed this multi-completion task
  const isCompletedByMember = task.memberHasCompleted || false;
  
  // Explicit assignments apply to parents as well as children. Parents may
  // still see and edit every family task, but may only complete it when they
  // are one of the selected members. Tasks without a selection stay family-wide.
  const explicitlyAssignedMemberIds = task.assignedMemberCompletions?.length
    ? task.assignedMemberCompletions.map(member => member.memberId)
    : task.sharedMemberCompletions?.length
      ? task.sharedMemberCompletions.map(member => member.memberId)
      : task.sharedMemberIds || [];
  const isTaskNotAssigned = Boolean(
    currentMemberId
    && explicitlyAssignedMemberIds.length > 0
    && !explicitlyAssignedMemberIds.includes(currentMemberId),
  );
  
  // Get assigned member names for tooltip (prefer assignedMemberCompletions over legacy sharedMemberCompletions)
  const assignedMemberNames = task.assignedMemberCompletions?.map(m => m.displayName).join(' & ') || 
    task.sharedMemberCompletions?.map(m => m.displayName).join(' & ') || '';
  const assigneeLabel = assignedTo?.displayName
    || assignedMemberNames
    || null;
  const assignedMembers = task.assignedMemberCompletions?.length
    ? task.assignedMemberCompletions
    : task.sharedMemberCompletions;
  const visibleMembers = visibleTaskParticipants(assignedMembers, currentMemberId, participantsExpanded);
  const visibleAssignedMembers = visibleTaskParticipants(task.assignedMemberCompletions, currentMemberId, participantsExpanded);
  const visibleSharedMembers = visibleTaskParticipants(task.sharedMemberCompletions, currentMemberId, participantsExpanded);
  const visibleCompletions = visibleTaskParticipants(task.completions, currentMemberId, participantsExpanded);
  // Family-wide daily multi-tasks do not have member rows to render their
  // progress. Keep the aggregate counter visible in both parent card layouts.
  const unassignedDailyTarget = task.recurrence === "daily" && (task.dailyTarget || 1) > 1
    && !task.assignedMemberCompletions?.length
    && !task.sharedMemberCompletions?.length
    ? task.dailyTarget
    : null;
  
  // Due date availability logic for one-time tasks
  const dueDateInfo = (() => {
    if (!task.dueDate || task.recurrence !== "none") return { notYet: false, expired: false, isLate: false, daysPast: 0 };
    const dateStr = String(task.dueDate).substring(0, 10);
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    const dueDateWindow = getDueDateWindow(dateStr, todayStr);
    
    return {
      notYet: dueDateWindow.notYet,
      expired: dueDateWindow.expired,
      isLate: dueDateWindow.isGraceDay,
      daysPast: Math.max(0, dueDateWindow.daysPastDue),
    };
  })();
  const submittedMemberStatus = t(
    task.isSharedTask && !task.requiresApproval && !dueDateInfo.isLate
      ? "tasks.memberStatusSubmittedOnly"
      : "tasks.memberStatusSubmitted"
  );
  const isDueToday = !!task.dueDate
    && task.recurrence === "none"
    && String(task.dueDate).substring(0, 10) === getLocalDateKey();
  
  // Task should appear grayed out if it's unavailable OR completed by this member OR due date not yet reached OR expired OR weekend-only unavailable OR awaiting approval
  const taskStatus = task.status as string;
  const isGrayedOut = isUnavailable || isCompletedByMember || dueDateInfo.notYet || dueDateInfo.expired || isWeekendUnavailable || taskStatus === "pending_approval" || task.status === "completed";

  // True when requiresApproval and at least one submission is still pending approval.
  // Used to show a yellow (amber) checkmark on the parent dashboard.
  const hasPendingApproval = (() => {
    // New-style multi-assignment (taskAssignments table)
    if (task.assignedMemberCompletions && task.assignedMemberCompletions.length > 0) {
      return task.assignedMemberCompletions.some(m => m.status === "pending");
    }
    // Legacy shared tasks (sharedMemberIds field) — API returns sharedMemberCompletions
    if (task.sharedMemberCompletions && task.sharedMemberCompletions.length > 0) {
      return task.sharedMemberCompletions.some(m => m.status === "pending");
    }
    // Multi-completion tasks: check completions array
    if (task.completions && task.completions.length > 0) {
      return task.completions.some(c => c.status === "pending");
    }
    // Single/family-wide: API sets memberCompletionStatus to family-wide status.
    // For daily/recurring tasks this is "pending" while waiting for approval.
    const memberStatus = (task as any).memberCompletionStatus;
    if (memberStatus === "pending") return true;
    // Fallback: task's own status field (set for one-time tasks)
    return taskStatus === "pending_approval";
  })();

  // Any explicitly assigned multi-member task remains visually open until
  // every assigned member has completed it. The task's aggregate status can
  // already be "completed" while individual daily targets are still open.
  const assignedCompletions = task.assignedMemberCompletions;
  const sharedCompletions = task.sharedMemberCompletions;
  const hasExplicitAssignees =
    (assignedCompletions?.length ?? 0) > 0 ||
    (sharedCompletions?.length ?? 0) > 0;
  const allAssigneesCompleted = assignedCompletions?.length
    ? assignedCompletions.every((member) => member.hasCompleted)
    : sharedCompletions?.length
      ? sharedCompletions.every((member) => member.hasCompleted)
      : false;
  const isVisuallyApproved = hasExplicitAssignees
    ? allAssigneesCompleted
    : task.status === "completed" || isCompletedByMember;
  const rejection = getParentTaskRejection({
    members: assignedMembers,
    currentMemberId,
    currentMemberStatus,
    hasPendingApproval,
    isVisuallyApproved,
    canComplete: Boolean(onComplete) && !(task as any).isShoppingList
      && !isGrayedOut && !isTaskNotAssigned,
  });
  const { taskVisualState } = rejection;
  const rejectionNotice = rejection.showNotice ? (
    <ParentTaskRejectionNotice
      taskId={task.id}
      names={rejection.rejectedMembers.map(member => member.displayName)}
      compact={compact}
      onRetry={rejection.canRetry ? () => onComplete?.(task.id) : undefined}
      isCompleting={isCompleting}
    />
  ) : null;
  const showDueTodayHighlight = isDueToday
    && taskVisualState === "open"
    && !isGrayedOut
    && !isTaskNotAssigned;

  // ── Fokus compact row ─────────────────────────────────────────────────────
  // Presentation only: the same assignment, due-date, availability and
  // rejection guards as the classic card decide whether the row can submit.
  if (variant === "fokus-row") {
    const isShopping = Boolean((task as any).isShoppingList);
    const target = (task as any).dailyTarget || 1;
    const isMultiDailyRemaining = task.recurrence === "daily"
      && target > 1
      && Boolean(currentMemberProgress)
      && (currentMemberProgress?.dailyProgress ?? 0) < target;
    const ownPending = currentMemberProgress
      ? currentMemberProgress.status === "pending" && !isMultiDailyRemaining
      : currentMemberStatus === "pending" || taskStatus === "pending_approval";
    const ownCompleted = currentMemberProgress
      ? Boolean(currentMemberProgress.hasCompleted)
      : isCompletedByMember || task.status === "completed";
    const ownGrayedOut = currentMemberProgress
      ? (isUnavailable || ownCompleted || dueDateInfo.notYet || dueDateInfo.expired || isWeekendUnavailable || ownPending)
      : isGrayedOut;
    const actionable = Boolean(onComplete) && !isShopping && !isTaskNotAssigned
      && !dueDateInfo.notYet && !dueDateInfo.expired && !ownGrayedOut
      && (!ownPending || rejection.canRetry);
    const rowState: FokusRowState = actionable
      ? (rejection.canRetry ? "retry" : "open")
      : (ownPending || taskVisualState === "submitted") ? "pending"
      : taskVisualState === "approved" ? "approved"
      : isShopping && !isGrayedOut ? "open"
      : "unavailable";
    const unavailableText = isTaskNotAssigned
      ? t("tasks.sharedTaskNotAssigned", { members: assignedMemberNames })
      : dueDateInfo.notYet ? t("tasks.dueDateNotYetTooltip")
      : dueDateInfo.expired ? t("tasks.dueDateExpiredTooltip")
      : isWeekendUnavailable ? t("tasks.weekendUnavailable")
      : getRecurringAvailabilityText() || undefined;
    const rejectedText = rejection.showNotice && rejection.rejectedMembers.length > 0
      ? t("fokus.m.rejectedBy", { names: rejection.rejectedMembers.map(m => m.displayName).join(", ") })
      : undefined;
    const dateText = (() => {
      if (!task.dueDate || task.recurrence !== "none") return null;
      const due = parse(String(task.dueDate).substring(0, 10), "yyyy-MM-dd", new Date());
      if (isNaN(due.getTime())) return null;
      if (dueDateInfo.isLate) return t("tasks.dueDateLate", { days: dueDateInfo.daysPast });
      const time = task.dueTime ? formatAppointmentTime(task.dueTime, (task as any).durationMinutes) : "";
      return [getScheduledDateText(due), time].filter(Boolean).join(", ");
    })();
    const unassignedTarget = unassignedDailyTarget;
    const ownProgress = currentMemberProgress?.dailyProgress ?? (task as any).dailyProgress ?? 0;
    return (
      <FokusTaskRow
        taskId={task.id}
        title={task.title}
        points={task.points}
        recurrence={task.recurrence}
        recurrenceDays={task.recurrenceDays ?? null}
        important={Boolean((task as any).isImportant)}
        requiresProof={Boolean(task.requiresProof)}
        iconEmoji={task.iconEmoji ?? null}
        state={rowState}
        statusText={rowState === "unavailable" ? unavailableText : rejectedText}
        dailyProgress={task.recurrence === "daily" && target > 1 ? { done: Math.min(unassignedTarget ? ((task as any).dailyProgress || 0) : ownProgress, target), target } : null}
        actionable={actionable}
        completing={isCompleting}
        onSubmit={() => onComplete?.(task.id)}
        metaExtra={[dateText, showAssignee ? (assigneeText ?? assigneeLabel) : null]}
        description={task.description}
        actions={(onClick || onDelete) ? (
          <span className="fk-row-tools">
            {onClick && (
              <button type="button" className="fk-icon-btn" onClick={() => onClick(task)} aria-label={t("fokus.m.editTask", { title: task.title })} data-testid={`button-fokus-edit-${task.id}`}>
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            {onDelete && (
              <button type="button" className="fk-icon-btn" onClick={() => onDelete(task)} aria-label={t("fokus.m.deleteTask", { title: task.title })} data-testid={`button-fokus-delete-${task.id}`}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </span>
        ) : null}
        extra={<>
          <FokusParticipants
            members={assignedMembers?.length ? assignedMembers : (task.completions ?? []).map(completion => ({ ...completion, displayName: completion.memberDisplayName }))}
            currentMemberId={currentMemberId}
            dailyTarget={task.recurrence === "daily" ? target : 1}
          />
          {isShopping ? (
          <ShoppingListSection taskId={task.id} expanded={shoppingListExpanded} onToggle={() => setShoppingListExpanded(v => !v)} />
          ) : null}
        </>}
      />
    );
  }

  // ── Compact (grid) rendering ──────────────────────────────────────────────
  if (compact) {
    // Date label shown directly on the compact card
    const compactDateText = (() => {
      // A computed interval boundary is availability information, not a calendar appointment.
      if (isUnavailable && getRecurringAvailabilityText()) {
        return { text: getRecurringAvailabilityText()!, color: "text-muted-foreground" };
      }
      // Weekend unavailable (weekdays-only task shown on Sat/Sun)
      if (isWeekendUnavailable) return { text: t('tasks.weekendUnavailable'), color: "text-muted-foreground" };
      // One-time task with due date
      if (task.dueDate && task.recurrence === "none") {
        const dateStr = typeof task.dueDate === "string" ? task.dueDate.substring(0, 10) : String(task.dueDate).substring(0, 10);
        const dueDate = parse(dateStr, "yyyy-MM-dd", new Date());
        if (isNaN(dueDate.getTime())) return null;
        if (dueDateInfo.expired) return { text: t('tasks.dueDateExpired'), color: "text-destructive" };
        if (dueDateInfo.isLate) return { text: t('tasks.dueDateLate', { days: dueDateInfo.daysPast }), color: "text-amber-600 dark:text-amber-400" };
        return {
          text: t('tasks.nextDateLabel', { date: getScheduledDateText(dueDate) }),
          color: isToday(dueDate) ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground",
        };
      }
      // Currently available recurring task — show the recurrence cadence so parents know when it repeats
      const r = task.recurrence;
      if (r === "daily") return { text: t('tasks.recurrenceDaily', { defaultValue: 'Daily' }), color: "text-muted-foreground" };
      if (r === "weekdays") return { text: t('tasks.recurrenceWeekdays', { defaultValue: 'Mon–Fri' }), color: "text-muted-foreground" };
      if (r === "weekly") return { text: t('tasks.recurrenceWeekly', { defaultValue: 'Weekly' }), color: "text-muted-foreground" };
      if (r === "monthly") return { text: t('tasks.recurrenceMonthly', { defaultValue: 'Monthly' }), color: "text-muted-foreground" };
      if (r === "yearly") return { text: t('tasks.recurrenceYearly', { defaultValue: 'Yearly' }), color: "text-muted-foreground" };
      if (task.recurrenceDays) return { text: t('tasks.recurrenceEveryN', { count: task.recurrenceDays, defaultValue: `Every ${task.recurrenceDays}d` }), color: "text-muted-foreground" };
      return null;
    })();

    // Recurrence label for the popover
    const recurrenceLabel = (() => {
      const r = task.recurrence;
      if (r === "none") return t('tasks.recurrenceNone', { defaultValue: 'One-time' });
      if (r === "daily") return t('tasks.recurrenceDaily', { defaultValue: 'Daily' });
      if (r === "weekdays") return t('tasks.recurrenceWeekdays', { defaultValue: 'Mon–Fri' });
      if (r === "weekly") return t('tasks.recurrenceWeekly', { defaultValue: 'Weekly' });
      if (r === "monthly") return t('tasks.recurrenceMonthly', { defaultValue: 'Monthly' });
      if (r === "yearly") return t('tasks.recurrenceYearly', { defaultValue: 'Yearly' });
      if (r === "immediate") return t('tasks.immediate', { defaultValue: 'Immediate Repeat' });
      return r;
    })();

    return (
      <motion.div
        id={`task-${task.id}`}
        className="min-w-0 w-full"
        initial={false}
        animate={{ scale: 1 }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        whileTap={onClick ? { scale: 0.98 } : undefined}
      >
        <Card
          className={`relative p-2 overflow-hidden transition-all h-full flex flex-col ${
            taskVisualState === 'approved' ? 'backdrop-blur-none' : 'backdrop-blur-md'
          } ${
            isGrayedOut ? 'bg-card/20' : `bg-card/80 ${taskVisualState === "open" ? "lc-task-card-open" : ""}`
          } ${isWeekendUnavailable ? 'lc-task-card-weekend-unavailable' : ''} ${showDueTodayHighlight ? 'lc-task-due-today' : ''} hover-elevate active-elevate-2 cursor-pointer`}
          data-task-visual-state={taskVisualState}
          data-testid={`card-task-${task.id}`}
          onClick={() => (task as any).isShoppingList ? setShoppingListExpanded(v => !v) : onClick?.(task)}
        >
          {rejectionNotice}
          {showDueTodayHighlight && (
            <div className="lc-due-today-badge lc-due-today-badge-compact" data-testid={`badge-due-today-${task.id}`}>
              <CalendarDays className="h-3 w-3" />
              {t("tasks.todayBadge")}
            </div>
          )}
          <div className="flex items-start gap-1.5 flex-1">
            {/* Compact emoji */}
            <motion.div
              className="text-xl flex-shrink-0 leading-none mt-0.5"
              data-testid={`text-task-icon-${task.id}`}
              animate={{ filter: isGrayedOut ? "grayscale(100%)" : "grayscale(0%)" }}
              transition={{ duration: 0.3 }}
            >
              {fokusActive ? <FokusTaskIcon className="h-5 w-5 text-primary" aria-hidden="true" /> : task.iconEmoji}
            </motion.div>

            {/* Title + date — only primary info directly visible */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1">
                <p
                  className="text-xs font-semibold truncate flex-1 leading-snug"
                  data-testid={`text-task-title-${task.id}`}
                >
                  {task.title}
                </p>
                {task.requiresProof && !isGrayedOut && (
                  <Camera className="h-3 w-3 text-sky-400 shrink-0" data-testid={`icon-camera-${task.id}`} />
                )}
                {isGrayedOut && (
                  isWeekendUnavailable
                    ? <Moon className="h-3 w-3 text-muted-foreground shrink-0" />
                    : <CheckCircle className={`h-3 w-3 shrink-0 ${hasPendingApproval ? "text-amber-400" : "text-green-500"}`} />
                )}
                {!isGrayedOut && hasPendingApproval && (
                  <CheckCircle className="h-3 w-3 shrink-0 text-amber-400" data-testid={`icon-pending-compact-${task.id}`} />
                )}
              </div>
              {compactDateText && (
                <p className={`text-[11px] truncate max-w-full leading-tight mt-0.5 ${compactDateText.color} ${
                  isWeekendUnavailable ? 'lc-weekend-unavailable-label font-semibold' : ''
                } ${isUnavailable ? 'font-semibold' : ''}`}>
                  {compactDateText.text}
                </p>
              )}
              {(task.isSharedTask || task.recurrence === "immediate") && (
                <div className="mt-1 flex min-w-0 flex-wrap gap-1 overflow-hidden">
                  {task.isSharedTask && (
                    <Badge className="lc-team-task-label gap-1 px-2 py-0.5 text-xs font-bold border">
                      <Users className="h-3.5 w-3.5" />
                      {t("tasks.sharedTaskLabel")}
                    </Badge>
                  )}
                  {task.recurrence === "immediate" && (
                    <Badge className="lc-immediate-task-label min-w-0 max-w-full gap-1 px-2 py-0.5 text-xs font-bold border" data-testid={`badge-immediate-${task.id}`}>
                      <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                      <span className="min-w-0 truncate">{t("tasks.immediate")}</span>
                    </Badge>
                  )}
                </div>
              )}
              {unassignedDailyTarget && (
                <div className="mt-1">
                  <DailyProgressBadge
                    completed={Math.min(((task as any).dailyProgress || 0), unassignedDailyTarget)}
                    total={unassignedDailyTarget}
                    testId={`daily-progress-${task.id}`}
                  />
                  <DailyTaskContributors task={task} compact />
                </div>
              )}
              {assignedMembers && assignedMembers.length > 0 && (
                <div className="mt-0.5">
                <CompactTaskParticipantNames id={`compact-participants-${task.id}`} members={visibleMembers} />
                <TaskParticipantToggle total={assignedMembers.length} expanded={participantsExpanded} onToggle={toggleParticipants} controls={`compact-participants-${task.id}`} />
                </div>
              )}
            </div>

            {/* Info popover — secondary details (points, assignee, recurrence) */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="flex-shrink-0 h-6 w-6 text-muted-foreground"
                  onClick={(e) => e.stopPropagation()}
                  data-testid={`button-info-task-${task.id}`}
                >
                  <Info className="h-3 w-3" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-44 p-2 text-xs space-y-1.5" side="top" align="end">
                {/* Points */}
                <div className="flex items-center gap-1.5">
                  <Star className="h-3 w-3 fill-yellow-400 text-yellow-400 shrink-0" />
                  <span data-testid={`badge-points-${task.id}`}>{task.points} {t('tasks.points', { defaultValue: 'pts' })}</span>
                </div>
                {/* Recurrence */}
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Calendar className="h-3 w-3 shrink-0" />
                  <span>{recurrenceLabel}</span>
                </div>
                {/* Assignee */}
                {assigneeLabel && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Users className="h-3 w-3 shrink-0" />
                    <span className="truncate">{assigneeLabel}</span>
                  </div>
                )}
                {assignedMembers && assignedMembers.length > 0 && (
                  <div className="space-y-0.5 border-t pt-1">
                    <div className="font-medium">
                      {task.isSharedTask ? t("tasks.assignmentModeTeam") : t("tasks.assignmentModeIndividual")}
                    </div>
                    {visibleTaskParticipants(assignedMembers, currentMemberId, true).map((member) => {
                      const status = member.status === "approved" || member.hasCompleted
                        ? t("tasks.memberStatusApproved")
                        : member.status === "pending" || (member as any).hasSubmitted
                          ? submittedMemberStatus
                          : member.status === "rejected"
                            ? t("tasks.memberStatusRejected")
                            : t("tasks.memberStatusOpen");
                      return <div key={member.memberId} className="text-muted-foreground truncate">{member.displayName}: {status}</div>;
                    })}
                  </div>
                )}
              </PopoverContent>
            </Popover>

            {/* Complete button — hidden for shopping list tasks (they complete via item-checking) */}
            {onComplete && !(task as any).isShoppingList && (
              isTaskNotAssigned ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size="icon"
                      variant="outline"
                      className="flex-shrink-0 h-7 w-7 opacity-50 cursor-not-allowed"
                      onClick={(e) => e.stopPropagation()}
                      disabled
                      data-testid={`button-complete-task-${task.id}`}
                    >
                      <Lock className="h-3 w-3" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{t('tasks.sharedTaskNotAssigned', { members: assignedMemberNames })}</p>
                  </TooltipContent>
                </Tooltip>
              ) : (dueDateInfo.notYet || dueDateInfo.expired) ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size="icon"
                      variant="outline"
                      className="flex-shrink-0 h-7 w-7 opacity-50 cursor-not-allowed"
                      onClick={(e) => e.stopPropagation()}
                      disabled
                      data-testid={`button-complete-task-${task.id}`}
                    >
                      <Lock className="h-3 w-3" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{dueDateInfo.notYet ? t('tasks.dueDateNotYetTooltip') : t('tasks.dueDateExpiredTooltip')}</p>
                  </TooltipContent>
                </Tooltip>
              ) : (
                <Button
                  size="icon"
                  variant={isGrayedOut ? "outline" : "default"}
                  className="flex-shrink-0 h-7 w-7"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isGrayedOut) onComplete(task.id);
                  }}
                  disabled={isCompleting || isGrayedOut}
                  data-testid={`button-complete-task-${task.id}`}
                >
                  <CheckCircle className="h-3 w-3" />
                </Button>
              )
            )}
          </div>
          {/* Shopping list expandable section in compact mode */}
          {(task as any).isShoppingList && (
            <div className="mt-1.5" onClick={(e) => e.stopPropagation()}>
              <ShoppingListSection
                taskId={task.id}
                expanded={shoppingListExpanded}
                onToggle={() => setShoppingListExpanded(v => !v)}
              />
            </div>
          )}
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div
      id={`task-${task.id}`}
      className="min-h-[140px] min-w-0 w-full"
      initial={false}
      animate={{
        scale: 1,
      }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      whileTap={onClick ? { scale: 0.98 } : undefined}
    >
      <Card
        className={`relative p-4 transition-all min-h-[140px] h-full flex flex-col ${
          taskVisualState === 'approved' ? 'backdrop-blur-none' : 'backdrop-blur-md'
        } ${
          isGrayedOut ? 'bg-card/20' : `bg-card/80 ${taskVisualState === "open" ? "lc-task-card-open" : ""}`
        } ${isWeekendUnavailable ? 'lc-task-card-weekend-unavailable' : ''} ${showDueTodayHighlight ? 'lc-task-due-today' : ''} ${onClick ? 'hover-elevate active-elevate-2 cursor-pointer' : ''}`}
        data-task-visual-state={taskVisualState}
        data-testid={`card-task-${task.id}`}
        onClick={() => onClick?.(task)}
      >
        {rejectionNotice}
        {showDueTodayHighlight && (
          <div className="lc-due-today-badge" data-testid={`badge-due-today-${task.id}`}>
            <CalendarDays className="h-4 w-4" />
            {t("tasks.todayBadge")}
          </div>
        )}
        <div className="flex items-start gap-3 flex-1">
          {/* Icon with points in star */}
          <div className="relative flex-shrink-0">
            <motion.div
              className="text-4xl"
              data-testid={`text-task-icon-${task.id}`}
              animate={{
                filter: isGrayedOut ? "grayscale(100%)" : "grayscale(0%)",
              }}
              transition={{ duration: 0.3 }}
            >
              {fokusActive ? <FokusTaskIcon className="h-5 w-5 text-primary" aria-hidden="true" /> : task.iconEmoji}
            </motion.div>
            <div className="absolute -bottom-1 -right-1 w-7 h-7 flex items-center justify-center">
              <Star className="absolute w-full h-full fill-yellow-400 text-yellow-400" />
              <span 
                className="relative z-10 text-xs font-bold text-black leading-none"
                data-testid={`badge-points-${task.id}`}
              >
                {task.points}
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3
                className="text-lg font-semibold truncate flex-1"
                data-testid={`text-task-title-${task.id}`}
              >
                {task.title}
              </h3>
              {task.requiresProof && !isGrayedOut && (
                <Camera className="h-4 w-4 text-sky-400 shrink-0" data-testid={`icon-camera-${task.id}`} />
              )}
              {isGrayedOut && (
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 200, damping: 15 }}
                  className="flex items-center gap-1"
                >
                  {isWeekendUnavailable
                    ? <Moon className="h-5 w-5 text-muted-foreground shrink-0" data-testid={`icon-weekend-${task.id}`} />
                    : <CheckCircle className={`h-5 w-5 shrink-0 ${hasPendingApproval ? "text-amber-400" : "text-green-500"}`} data-testid={`icon-done-${task.id}`} />
                  }
                </motion.div>
              )}
              {!isGrayedOut && hasPendingApproval && (
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 200, damping: 15 }}
                >
                  <CheckCircle className="h-5 w-5 shrink-0 text-amber-400" data-testid={`icon-pending-approval-${task.id}`} />
                </motion.div>
              )}
              {/* Multi-Completion Counter Badge */}
              {task.maxCompletions !== null && task.maxCompletions !== undefined && (
                <Badge 
                  variant="secondary" 
                  className="shrink-0 text-xs"
                  data-testid={`badge-multi-completion-${task.id}`}
                >
                  {(task.completions?.filter(c => c.status === "approved").length) || 0}/{task.maxCompletions}
                </Badge>
              )}
            </div>

            {task.recurrence === "immediate" && (
              <Badge className="lc-immediate-task-label mb-2 gap-1.5 px-3 py-1 text-sm font-bold border" data-testid={`badge-immediate-${task.id}`}>
                <RefreshCw className="h-4 w-4" />
                {t("tasks.immediate")}
              </Badge>
            )}

            {unassignedDailyTarget && (
              <div className="mb-2">
                <DailyProgressBadge
                  completed={Math.min(((task as any).dailyProgress || 0), unassignedDailyTarget)}
                  total={unassignedDailyTarget}
                  testId={`daily-progress-${task.id}`}
                />
                <DailyTaskContributors task={task} />
              </div>
            )}
            
            {isUnavailable && getRecurringAvailabilityText() && (
              <div className="mb-1">
                <Badge variant="outline" className="lc-next-date-label text-sm gap-2 px-3 py-1.5 font-bold" data-testid={`badge-next-available-${task.id}`}>
                  <Clock className="h-4 w-4" />
                  {getRecurringAvailabilityText()}
                </Badge>
              </div>
            )}

            {isWeekendUnavailable && (
              <div className="mb-1">
                <Badge
                  variant="outline"
                  className="lc-next-date-label text-sm gap-2 px-3 py-1.5 font-bold"
                  data-testid={`badge-weekend-${task.id}`}
                >
                  <Moon className="h-4 w-4" />
                  {t('tasks.weekendUnavailable')}
                </Badge>
              </div>
            )}

            {/* Due date display for one-time tasks */}
            {task.dueDate && task.recurrence === "none" && (() => {
              const dateStr = typeof task.dueDate === "string" ? task.dueDate.substring(0, 10) : String(task.dueDate).substring(0, 10);
              const dueDate = parse(dateStr, "yyyy-MM-dd", new Date());
              if (isNaN(dueDate.getTime())) return null;
              const locale = getDateLocale();
              const dueDateIsToday = isToday(dueDate);
              let colorClass = "text-muted-foreground";
               let badgeText = t('tasks.nextDateLabel', { date: getScheduledDateText(dueDate) });
              
              if (dueDateInfo.expired) {
                colorClass = "text-destructive";
                badgeText = t('tasks.dueDateExpired');
              } else if (dueDateInfo.isLate) {
                colorClass = "text-amber-600 dark:text-amber-400";
                badgeText = t('tasks.dueDateLate', { days: dueDateInfo.daysPast });
               } else if (dueDateIsToday) {
                 colorClass = "text-amber-600 dark:text-amber-400";
              }

              return (
                <div className="mb-1">
                  <Badge variant="outline" className={`lc-next-date-label text-sm gap-2 px-3 py-1.5 font-bold ${colorClass}`} data-testid={`badge-due-date-${task.id}`}>
                    <CalendarDays className="h-4 w-4" />
                    {badgeText}
                    {(task.dueTime || task.durationMinutes) && (
                      <span>· {formatAppointmentTime(task.dueTime, task.durationMinutes, t("calendar.allDay", "Ganztägig"))}</span>
                    )}
                  </Badge>
                </div>
              );
            })()}
            
            {task.description && (
              <p
                className="text-sm text-muted-foreground mb-2 line-clamp-2"
                data-testid={`text-task-description-${task.id}`}
              >
                {task.description}
              </p>
            )}

            {/* Shopping List Items */}
            {(task as any).isShoppingList && (
              <ShoppingListSection taskId={task.id} />
            )}

            {/* Multi-Completion Participants */}
            {task.maxCompletions !== null && task.completions && task.completions.length > 0 && (
              <div className="mb-2" data-testid={`participants-${task.id}`}>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  {t('tasks.participants')}:
                </p>
                <TaskParticipantToggle total={task.completions.length} expanded={participantsExpanded} onToggle={toggleParticipants} controls={`participant-list-${task.id}`} />
                </div>
                <div id={`participant-list-${task.id}`} className="flex flex-wrap gap-1.5">
                  {visibleCompletions.map((completion) => (
                    <Badge 
                      key={completion.id} 
                      variant="secondary" 
                      className="gap-1.5 text-xs"
                      data-testid={`participant-${completion.memberId}`}
                    >
                      <Avatar className="h-4 w-4">
                        <AvatarImage src={getAvatarUrl(completion.memberActiveSkinId, completion.memberAvatarUrl, completion.memberUseCustomAvatar)} />
                        <AvatarFallback 
                          className="text-xs text-white font-bold"
                          style={{ backgroundColor: completion.memberColor }}
                        >
                          {completion.memberDisplayName[0]}
                        </AvatarFallback>
                      </Avatar>
                      {completion.memberDisplayName}
                      {completion.status === "pending" && " ⏳"}
                      {completion.status === "approved" && " ✓"}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Multi-Assignment Task Progress (new style - uses taskAssignments) */}
            {task.assignedMemberCompletions && task.assignedMemberCompletions.length > 0 && (
              <div className="mb-2" data-testid={`assigned-progress-${task.id}`}>
                <div className="flex items-center gap-2 mb-1.5">
                  {task.isSharedTask ? (
                    <Badge className="lc-team-task-label gap-1.5 px-3 py-1 text-sm font-bold border">
                      <Users className="h-4 w-4" />
                      {t("tasks.sharedTaskLabel")}
                    </Badge>
                  ) : (
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                  <p className="text-xs font-medium text-muted-foreground">
                    {!task.isSharedTask && `${t('tasks.assignmentModeIndividual')} · `}{t('tasks.sharedProgress', {
                      completed: task.assignedMemberCompletions.filter(m => m.hasCompleted).length,
                      total: task.assignedMemberCompletions.length
                    })}
                  </p>
                  <div className="ml-auto">
                    <TaskParticipantToggle total={task.assignedMemberCompletions.length} expanded={participantsExpanded} onToggle={toggleParticipants} controls={`assigned-list-${task.id}`} />
                  </div>
                </div>
                <div id={`assigned-list-${task.id}`} className="flex flex-col items-start gap-1.5">
                  {visibleAssignedMembers.map((member) => {
                    if (task.dailyTarget > 1) {
                      return (
                        <DailyProgressBadge
                          key={member.memberId}
                          displayName={member.displayName}
                          completed={member.dailyProgress || 0}
                          total={task.dailyTarget}
                          testId={`daily-progress-${task.id}-${member.memberId}`}
                        />
                      );
                    }
                    const hasSubmitted = member.hasSubmitted ?? (member.status !== null);
                    return (
                      <Badge 
                        key={member.memberId} 
                        variant={member.status === "rejected" ? "destructive" : hasSubmitted ? "default" : "outline"}
                        className={`gap-1.5 text-xs ${member.hasCompleted ? "lc-task-member-completed" : ""}`}
                        data-testid={`assigned-member-${member.memberId}`}
                      >
                        <Avatar className="h-4 w-4">
                          <AvatarImage src={getAvatarUrl(member.activeSkinId, member.avatarUrl, member.useCustomAvatar)} />
                          <AvatarFallback 
                            className="text-xs text-white font-bold"
                            style={{ backgroundColor: member.color }}
                          >
                            {member.displayName[0]}
                          </AvatarFallback>
                        </Avatar>
                        {member.displayName} · {member.status === "approved"
                          ? t("tasks.memberStatusApproved")
                          : member.status === "pending"
                            ? submittedMemberStatus
                            : member.status === "rejected"
                              ? t("tasks.memberStatusRejected")
                              : t("tasks.memberStatusOpen")}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Legacy Shared Task Progress (uses sharedMemberIds field) */}
            {task.isSharedTask && task.sharedMemberCompletions && task.sharedMemberCompletions.length > 0 && !task.assignedMemberCompletions && (
              <div className="mb-2" data-testid={`shared-progress-${task.id}`}>
                <div className="flex items-center gap-2 mb-1.5">
                  <Badge className="lc-team-task-label gap-1.5 px-3 py-1 text-sm font-bold border">
                    <Users className="h-4 w-4" />
                    {t("tasks.sharedTaskLabel")}
                  </Badge>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t('tasks.sharedProgress', {
                      completed: task.sharedMemberCompletions.filter(m => m.hasCompleted).length,
                      total: task.sharedMemberCompletions.length
                    })}
                  </p>
                  <div className="ml-auto">
                    <TaskParticipantToggle total={task.sharedMemberCompletions.length} expanded={participantsExpanded} onToggle={toggleParticipants} controls={`shared-list-${task.id}`} />
                  </div>
                </div>
                <div id={`shared-list-${task.id}`} className="flex flex-col items-start gap-1.5">
                  {visibleSharedMembers.map((member) => task.dailyTarget > 1 ? (
                    <DailyProgressBadge
                      key={member.memberId}
                      displayName={member.displayName}
                      completed={member.dailyProgress || 0}
                      total={task.dailyTarget}
                      testId={`daily-progress-${task.id}-${member.memberId}`}
                    />
                  ) : (
                    <Badge
                      key={member.memberId} 
                      variant={member.status === "rejected" ? "destructive" : member.hasCompleted ? "default" : "outline"}
                      className={`gap-1.5 text-xs ${member.hasCompleted ? "lc-task-member-completed" : ""}`}
                      data-testid={`shared-member-${member.memberId}`}
                    >
                      <Avatar className="h-4 w-4">
                        <AvatarImage src={getAvatarUrl(member.activeSkinId, member.avatarUrl, member.useCustomAvatar)} />
                        <AvatarFallback 
                          className="text-xs text-white font-bold"
                          style={{ backgroundColor: member.color }}
                        >
                          {member.displayName[0]}
                        </AvatarFallback>
                      </Avatar>
                      {member.displayName} · {member.status === "approved" || member.hasCompleted
                        ? t("tasks.memberStatusApproved")
                        : member.status === "pending"
                          ? submittedMemberStatus
                          : member.status === "rejected"
                            ? t("tasks.memberStatusRejected")
                            : t("tasks.memberStatusOpen")}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              {task.requiresProof && (
                <div className="flex items-center gap-1" data-testid={`icon-requires-proof-${task.id}`}>
                  <Camera className="h-3 w-3" />
                  <span>{t('tasks.photoRequired')}</span>
                </div>
              )}
              
              {!task.requiresApproval && !hasPendingApproval && (
                <div className="flex items-center gap-1 text-primary" data-testid={`icon-auto-approved-${task.id}`}>
                  <Zap className="h-3 w-3" />
                  <span>{t('tasks.autoApproved')}</span>
                </div>
              )}

              {showAssignee && assigneeLabel && (
                <div className="flex items-center gap-1.5">
                  {assignedTo && (
                    <Avatar className="h-5 w-5">
                      <AvatarImage src={getAvatarUrl(assignedTo.activeSkinId, assignedTo.avatarUrl, assignedTo.useCustomAvatar)} />
                      <AvatarFallback
                        style={{ backgroundColor: assignedTo.color }}
                        className="text-white text-xs"
                      >
                        {assignedTo.displayName[0]}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <Users className="h-3.5 w-3.5" />
                  <span className="text-xs" data-testid={`text-assignee-${task.id}`}>
                    {assigneeLabel}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Compact complete button — hidden for shopping list tasks */}
          {onComplete && !(task as any).isShoppingList && (
            isTaskNotAssigned ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="outline"
                    className="flex-shrink-0 opacity-50 cursor-not-allowed"
                    onClick={(e) => e.stopPropagation()}
                    disabled
                    data-testid={`button-complete-task-${task.id}`}
                  >
                    <Lock className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t('tasks.sharedTaskNotAssigned', { members: assignedMemberNames })}</p>
                </TooltipContent>
              </Tooltip>
            ) : (dueDateInfo.notYet || dueDateInfo.expired) ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="outline"
                    className="flex-shrink-0 opacity-50 cursor-not-allowed"
                    onClick={(e) => e.stopPropagation()}
                    disabled
                    data-testid={`button-complete-task-${task.id}`}
                  >
                    <Lock className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{dueDateInfo.notYet 
                    ? t('tasks.dueDateNotYetTooltip') 
                    : t('tasks.dueDateExpiredTooltip')}</p>
                </TooltipContent>
              </Tooltip>
            ) : (
              <Button
                size="icon"
                variant={isGrayedOut ? "outline" : "default"}
                className="flex-shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isGrayedOut) {
                    onComplete(task.id);
                  }
                }}
                disabled={isCompleting || isGrayedOut}
                data-testid={`button-complete-task-${task.id}`}
              >
                <CheckCircle className="h-5 w-5" />
              </Button>
            )
          )}
        </div>
      </Card>
    </motion.div>
  );
}
