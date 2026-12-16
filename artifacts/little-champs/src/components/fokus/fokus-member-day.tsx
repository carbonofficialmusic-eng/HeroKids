import { useId, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { ArrowRight, Check, ChevronDown, Clock, MessageSquare, SlidersHorizontal } from "lucide-react";
import { fokusMemberHref } from "./fokus-member-nav";

export type FokusDayFilter = "all" | "daily" | "weekly" | "monthly" | "onetime";
type RowTask = { id: string };
type Appointment = { id: string; title: string; dueDate?: string | Date | null; dueTime?: string | null };

type Props<T extends RowTask> = {
  openTasks: T[];
  pendingTasks: T[];
  approvedTasks: T[];
  renderRow: (task: T) => ReactNode;
  filter: FokusDayFilter;
  onFilterChange: (f: FokusDayFilter) => void;
  appointments: Appointment[];
  todayKey: string;
  pinboard: ReactNode;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
};

const FILTERS: FokusDayFilter[] = ["all", "daily", "weekly", "monthly", "onetime"];

/** Collapsible summary (native disclosure semantics via button + region). */
function Summary<T extends RowTask>({ tone, label, tasks, renderRow, testId }: { tone: "pending" | "approved"; label: string; tasks: T[]; renderRow: (t: T) => ReactNode; testId: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (tasks.length === 0) return null;
  return (
    <div className={`fk-sum fk-sum-${tone}`} data-testid={testId}>
      <button type="button" className="fk-sum-head" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
        {tone === "pending" ? <span className="fk-sum-clock" aria-hidden="true"><Clock className="h-4 w-4" /></span> : <span className="fk-sum-check" aria-hidden="true"><Check className="h-3 w-3" /></span>}
        <span className="flex-1 text-left">{label}</span>
        <span className="fk-sum-count">{tasks.length}</span>
        <ChevronDown className={`h-4 w-4 fk-sum-chevron${open ? " is-open" : ""}`} aria-hidden="true" />
      </button>
      {open && <div id={id} className="fk-sum-body">{tasks.map((t) => <div key={t.id}>{renderRow(t)}</div>)}</div>}
    </div>
  );
}

export function FokusMemberDay<T extends RowTask>(p: Props<T>) {
  const { t, i18n } = useTranslation();
  const [filterOpen, setFilterOpen] = useState(false);
  const filterId = useId();
  const fmtDay = (d: string) => d === p.todayKey
    ? t("fokus.today")
    : new Intl.DateTimeFormat(i18n.language, { weekday: "short", day: "numeric", month: "short" }).format(new Date(`${d}T12:00:00`));
  const groups = p.appointments.slice(0, 3).reduce<Record<string, Appointment[]>>((acc, a) => {
    const k = String(a.dueDate).slice(0, 10);
    (acc[k] ||= []).push(a);
    return acc;
  }, {});

  return (
    <div className="fk-day" data-testid="fokus-member-day">
      <div className="fk-day-main">
        <section className="fk-dcard" aria-labelledby="fk-day-next">
          <h2 id="fk-day-next" className="fk-dtitle">{t("fokus.m.next")}</h2>
          {p.appointments.length === 0 ? (
            <p className="fk-muted">{t("fokus.m.noAppointments")}</p>
          ) : (
            Object.entries(groups).map(([day, items]) => (
              <div key={day} className="fk-appt-group">
                <p className="fk-muted">{fmtDay(day)}</p>
                <ul className="fk-appt-list">
                  {items.map((a) => (
                    <li key={a.id}>
                      <span className="fk-appt-t">{a.dueTime || "–"}</span>
                      <span className="truncate">{a.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
          <Link href="/calendar" className="fk-mlink" data-testid="link-fokus-member-calendar">{t("fokus.m.allAppointments")}</Link>
        </section>

        <section className="fk-dcard fk-task-container" aria-labelledby="fk-day-tasks">
          <div className="fk-dcard-head">
            <h2 id="fk-day-tasks" className="fk-dtitle">{t("fokus.m.tasksToday")}</h2>
            <button type="button" className="fk-mbtn fk-mbtn-ghost" aria-expanded={filterOpen} aria-controls={filterId} onClick={() => setFilterOpen((v) => !v)} data-testid="button-fokus-day-filter">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              {t("fokus.m.filter")}
              {p.filter !== "all" && <span className="fk-filter-current">· {t(`fokus.m.filter_${p.filter}`)}</span>}
            </button>
          </div>
          {filterOpen && (
            <div id={filterId} className="fk-filter-row" role="group" aria-label={t("fokus.m.filter")}>
              {FILTERS.map((f) => (
                <button key={f} type="button" className="fk-chip" aria-pressed={p.filter === f} onClick={() => p.onFilterChange(f)} data-testid={`button-fokus-day-filter-${f}`}>
                  {t(`fokus.m.filter_${f}`)}
                </button>
              ))}
            </div>
          )}

          {p.loading ? (
            <div aria-busy="true" className="space-y-2">{[0, 1, 2].map(i => <div key={i} className="fk-skeleton" />)}</div>
          ) : p.error ? (
            <div className="fk-empty" role="alert">
              <p>{t("fokus.loadError")}</p>
              {p.onRetry && <button type="button" className="fk-mbtn fk-mbtn-outline" onClick={p.onRetry}>{t("fokus.retry")}</button>}
            </div>
          ) : p.openTasks.length === 0 ? (
            <div className="fk-day-empty" data-testid="fokus-day-empty">
              <span className="fk-day-empty-icon" aria-hidden="true"><Check className="h-5 w-5" /></span>
              <div>
                <p className="font-bold">{t("fokus.m.nothingOpen")}</p>
                <p className="fk-muted">{t("fokus.m.nothingOpenHint")}</p>
              </div>
            </div>
          ) : (
            <div className="fk-rows">{p.openTasks.map((task) => <div key={task.id}>{p.renderRow(task)}</div>)}</div>
          )}

          {!p.loading && !p.error && <div className="fk-sums">
            <Summary tone="pending" label={t("fokus.m.waiting")} tasks={p.pendingTasks} renderRow={p.renderRow} testId="fokus-day-pending" />
            <Summary tone="approved" label={t("fokus.m.approved")} tasks={p.approvedTasks} renderRow={p.renderRow} testId="fokus-day-approved" />
          </div>}
          <Link href={fokusMemberHref("tasks")} className="fk-mlink" data-testid="link-fokus-all-tasks">
            {t("fokus.m.allTasks")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        <section id="pinboard" className="fk-dcard" aria-labelledby="fk-day-pinboard" data-testid="fokus-day-pinboard">
          <h2 id="fk-day-pinboard" className="fk-dtitle flex items-center gap-2">
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            {t("pinboard.title")}
          </h2>
          {p.pinboard}
        </section>
      </div>
    </div>
  );
}
