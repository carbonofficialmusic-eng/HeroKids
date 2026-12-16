import { useId, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, Camera, Check, Circle, Clock, Heart, Home, Loader2, LockKeyhole, RotateCcw, Star } from "lucide-react";
import { DailyProgressBadge } from "@/components/daily-progress-badge";

export type FokusRowState = "open" | "retry" | "pending" | "approved" | "unavailable";

const HOUSEHOLD_EMOJIS = new Set(["🧹", "🍽️", "🗑️", "🧺", "🛁", "🧼", "🪣", "🧽"]);
const SCHOOL_EMOJIS = new Set(["📚", "✏️", "📝", "📖", "🎒", "✍️", "📓", "🎓"]);
const SELFCARE_EMOJIS = new Set(["🦷", "🚿", "💇", "🛏️", "👕", "👟", "🧴"]);

function getExistingCategoryIcon(iconEmoji: string | null) {
  const emoji = iconEmoji || "⭐";
  if (HOUSEHOLD_EMOJIS.has(emoji)) return Home;
  if (SCHOOL_EMOJIS.has(emoji)) return BookOpen;
  if (SELFCARE_EMOJIS.has(emoji)) return Heart;
  return Star;
}

type Props = {
  taskId: string;
  title: string;
  points: number;
  recurrence: string;
  recurrenceDays?: number | null;
  important?: boolean;
  requiresProof?: boolean;
  /** Existing task emoji used to resolve the monochrome category icon. */
  iconEmoji?: string | null;
  state: FokusRowState;
  /** Existing card status text (e.g. slots taken, available again, waiting for others). */
  statusText?: string;
  dailyProgress?: { done: number; target: number } | null;
  /** Calculated by the existing card guards; the row never decides on its own. */
  actionable: boolean;
  completing: boolean;
  onSubmit: () => void;
  /** Due date / appointment label, assignees, etc. Appended to the meta line. */
  metaExtra?: (string | null | undefined | false)[];
  description?: string | null;
  /** Secondary actions (edit, delete) rendered beside the main action. */
  actions?: ReactNode;
  extra?: ReactNode;
};

/**
 * Compact Fokus task row. Pure presentation: actionability and the submit path
 * (photo dialog vs. direct completion) come from the existing task cards.
 */
export function FokusTaskRow({ taskId, title, points, recurrence, recurrenceDays, important, requiresProof, iconEmoji, state, statusText, dailyProgress, actionable, completing, onSubmit, metaExtra, description, actions, extra }: Props) {
  const { t } = useTranslation();
  const [showDetails, setShowDetails] = useState(false);
  const detailsId = useId();
  const rec = recurrenceDays
    ? t("fokus.m.recInterval", { count: recurrenceDays })
    : ({ daily: t("fokus.m.recDaily"), weekdays: t("fokus.m.recWeekdays"), weekly: t("fokus.m.recWeekly"), monthly: t("fokus.m.recMonthly"), yearly: t("fokus.m.recYearly"), immediate: t("fokus.m.recImmediate"), none: t("fokus.m.recOnce") } as Record<string, string>)[recurrence] ?? "";
  const stateLabel = {
    open: t("fokus.m.statusOpen"),
    retry: t("fokus.m.statusRetry"),
    pending: t("fokus.m.waiting"),
    approved: t("fokus.m.approved"),
    unavailable: statusText || t("fokus.m.statusUnavailable"),
  }[state];
  const StatusIcon = { open: Circle, retry: RotateCcw, pending: Clock, approved: Check, unavailable: LockKeyhole }[state];
  const CategoryIcon = iconEmoji !== undefined ? getExistingCategoryIcon(iconEmoji) : null;
  const meta = [rec, ...(metaExtra ?? [])].filter(Boolean).join(" · ");
  const desc = description?.trim();

  return (
    <div className={`fk-row fk-row-${state}`} data-testid={`fokus-task-row-${taskId}`} data-row-state={state} id={`task-${taskId}`}>
      {CategoryIcon && (
        <span className="fk-row-cat-icon" aria-hidden="true">
          <CategoryIcon />
        </span>
      )}
      <div className="fk-row-main">
        <p className="fk-row-title">
          <span>{title}</span>
          {important && <span className="fk-row-flag">{t("fokus.m.important")}</span>}
        </p>
        <div className="fk-row-statusline">
          <span className="fk-row-status" data-testid={`fokus-task-status-${taskId}`}>
            <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {stateLabel}
          </span>
          <span className="fk-row-points" data-testid={`fokus-task-points-${taskId}`}>
            {t("fokus.m.pointsShort", { count: points })}
          </span>
          {meta && <p className="fk-row-meta">{meta}</p>}
        </div>
        {dailyProgress && dailyProgress.target > 1 && (
          <div className="fk-row-note" data-testid={`fokus-daily-progress-${taskId}`}>
            <DailyProgressBadge completed={dailyProgress.done} total={dailyProgress.target} />
            <span>{dailyProgress.done}/{dailyProgress.target}×</span>
          </div>
        )}
        {state !== "unavailable" && statusText && state !== "open" && <p className="fk-row-note">{statusText}</p>}
        {requiresProof && actionable && (
          <p className="fk-row-note"><Camera className="h-4 w-4" aria-hidden="true" /> {t("fokus.m.photoRequired")}</p>
        )}
        {desc && (
          <>
            <p id={detailsId} className={showDetails ? "fk-row-desc is-open" : "fk-row-desc"}>{desc}</p>
            {desc.length > 90 && (
              <button type="button" className="fk-row-more" aria-expanded={showDetails} aria-controls={detailsId} onClick={() => setShowDetails((v) => !v)} data-testid={`button-fokus-details-${taskId}`}>
                {showDetails ? t("fokus.m.lessDetails") : t("fokus.m.moreDetails")}
              </button>
            )}
          </>
        )}
        {extra}
      </div>
      <div className="fk-row-side">
        {actionable ? (
          <button
            type="button"
            className={requiresProof ? "fk-mbtn fk-mbtn-outline" : "fk-mbtn fk-mbtn-primary"}
            onClick={onSubmit}
            disabled={completing}
            aria-busy={completing || undefined}
            data-testid={`button-fokus-submit-${taskId}`}
          >
            {completing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {completing ? t("fokus.m.completing") : state === "retry" ? t("fokus.m.resubmit") : requiresProof ? t("fokus.m.submitPhoto") : t("fokus.m.submit")}
          </button>
        ) : null}
        {actions}
      </div>
    </div>
  );
}
