import { AlertTriangle, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export function ParentTaskRejectionNotice({
  taskId,
  names,
  compact,
  onRetry,
  isCompleting,
}: {
  taskId: string;
  names: string[];
  compact?: boolean;
  onRetry?: () => void;
  isCompleting?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div
      className={`lc-parent-rejected-notice mb-3 ${compact ? "p-2" : "p-3"}`}
      data-testid={`rejection-notice-${taskId}`}
      onClick={event => event.stopPropagation()}
    >
      <span className="lc-rejected-label">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {t("tasks.memberStatusRejected")}
      </span>
      {names.length > 0 && (
        <p className="mt-1.5 text-sm font-semibold break-words" data-testid={`rejected-members-${taskId}`}>
          {names.join(", ")}
        </p>
      )}
      {onRetry && (
        <Button
          type="button"
          className={`lc-rejected-retry mt-2 ${compact ? "lc-rejected-retry-compact" : ""}`}
          disabled={isCompleting}
          onClick={event => { event.stopPropagation(); onRetry(); }}
          data-testid={`button-retry-task-${taskId}`}
        >
          <RefreshCw className={`h-4 w-4 ${isCompleting ? "animate-spin" : ""}`} aria-hidden="true" />
          {t("kidDashboard.tryAgain")}
        </Button>
      )}
    </div>
  );
}
