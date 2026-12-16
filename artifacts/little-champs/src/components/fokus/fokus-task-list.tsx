import { useId, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronDown, Clock, ListChecks } from "lucide-react";

export type FokusListFilter = "all" | "daily" | "weekly" | "monthly" | "onetime";
export const FOKUS_LIST_FILTERS: FokusListFilter[] = ["all", "daily", "weekly", "monthly", "onetime"];

type FilterableTask = { recurrence: string; recurrenceDays?: number | null };

/**
 * Cadence filter for the full Fokus task list. Unlike the home lists it never
 * hides dated/upcoming tasks by date — it only narrows by recurrence.
 */
export function matchesFokusListFilter(task: FilterableTask, filter: FokusListFilter) {
  if (filter === "all") return true;
  if (filter === "daily") return task.recurrence === "daily" || task.recurrence === "weekdays" || task.recurrence === "immediate";
  if (filter === "weekly") return task.recurrence === "weekly";
  if (filter === "monthly") return task.recurrence === "monthly" || task.recurrence === "yearly" || (task.recurrence === "none" && !!task.recurrenceDays);
  return task.recurrence === "none" && !task.recurrenceDays;
}

export type FokusListSection<T> = {
  id: string;
  title: string;
  tasks: T[];
  /** Collapsible summary groups (pending / approved). */
  tone?: "pending" | "approved";
};

type Props<T extends { id: string }> = {
  title: string;
  intro?: string;
  sections: FokusListSection<T>[];
  renderRow: (task: T) => ReactNode;
  filter: FokusListFilter;
  onFilterChange: (f: FokusListFilter) => void;
  headerActions?: ReactNode;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  cardClassName?: string;
  testId?: string;
};

function Group<T extends { id: string }>({ section, renderRow }: { section: FokusListSection<T>; renderRow: (t: T) => ReactNode }) {
  // A deep link (#task-<id>) into a collapsed group opens it so the row can mount.
  const [open, setOpen] = useState(() => typeof window !== "undefined"
    && section.tasks.some((t) => window.location.hash === `#task-${t.id}`));
  const id = useId();
  if (!section.tasks.length) return null;
  if (!section.tone) {
    return (
      <section className="fk-list-sec" aria-label={section.title} data-testid={`fokus-list-${section.id}`} id={`section-${section.id}`}>
        <h3 className="fk-list-sec-title">{section.title} <span className="fk-sum-count">{section.tasks.length}</span></h3>
        <div className="fk-rows">{section.tasks.map((t) => <div key={t.id}>{renderRow(t)}</div>)}</div>
      </section>
    );
  }
  return (
    <div className={`fk-sum fk-sum-${section.tone}`} data-testid={`fokus-list-${section.id}`}>
      <button type="button" className="fk-sum-head" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
        {section.tone === "pending" ? <span className="fk-sum-clock" aria-hidden="true"><Clock className="h-4 w-4" /></span> : <span className="fk-sum-check" aria-hidden="true"><Check className="h-3 w-3" /></span>}
        <span className="flex-1 text-left">{section.title}</span>
        <span className="fk-sum-count">{section.tasks.length}</span>
        <ChevronDown className={`h-4 w-4 fk-sum-chevron${open ? " is-open" : ""}`} aria-hidden="true" />
      </button>
      {open && <div id={id} className="fk-sum-body">{section.tasks.map((t) => <div key={t.id}>{renderRow(t)}</div>)}</div>}
    </div>
  );
}

/** Full Fokus task list (shared by care team and members). Same compact rows as the home lists. */
export function FokusTaskList<T extends { id: string }>({ title, intro, sections, renderRow, filter, onFilterChange, headerActions, loading, error, onRetry, cardClassName = "fk-dcard", testId = "fokus-task-list" }: Props<T>) {
  const { t } = useTranslation();
  const total = sections.reduce((n, s) => n + s.tasks.length, 0);
  const plain = sections.filter((s) => !s.tone);
  const groups = sections.filter((s) => s.tone);
  return (
    <section className={`${cardClassName} fk-tasklist fk-task-container`} aria-labelledby={`${testId}-title`} data-testid={testId} id="section-all-tasks">
      <div className="fk-dcard-head">
        <div className="min-w-0">
          <h2 id={`${testId}-title`} className="fk-dtitle">{title}</h2>
          {intro && <p className="fk-muted">{intro}</p>}
        </div>
        {headerActions && <div className="fk-vlinks">{headerActions}</div>}
      </div>
      <div className="fk-filter-row" role="group" aria-label={t("fokus.m.filter")}>
        {FOKUS_LIST_FILTERS.map((f) => (
          <button key={f} type="button" className="fk-chip" aria-pressed={filter === f} onClick={() => onFilterChange(f)} data-testid={`button-fokus-list-filter-${f}`}>
            {t(`fokus.m.filter_${f}`)}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="space-y-2" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="fk-skeleton" />)}</div>
      ) : error ? (
        <div className="fk-empty">
          <p>{t("fokus.loadError")}</p>
          {onRetry && <button type="button" className="fk-mbtn fk-mbtn-ghost" onClick={onRetry}>{t("fokus.retry")}</button>}
        </div>
      ) : total === 0 ? (
        <div className="fk-day-empty" data-testid={`${testId}-empty`}>
          <span className="fk-day-empty-icon" aria-hidden="true"><ListChecks className="h-5 w-5" /></span>
          <div>
            <p className="font-bold">{t("fokus.m.listEmpty")}</p>
            <p className="fk-muted">{filter === "all" ? t("fokus.m.listEmptyHint") : t("fokus.m.listEmptyFilter")}</p>
          </div>
        </div>
      ) : (
        <>
          {plain.map((s) => <Group key={s.id} section={s} renderRow={renderRow} />)}
          {groups.some((g) => g.tasks.length) && (
            <div className="fk-sums">{groups.map((s) => <Group key={s.id} section={s} renderRow={renderRow} />)}</div>
          )}
        </>
      )}
    </section>
  );
}
