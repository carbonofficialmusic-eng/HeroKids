import { useId, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { ArrowRight, Check, ChevronDown, Gift, SlidersHorizontal } from "lucide-react";
import { fokusMemberHref } from "./fokus-member-nav";

export type FokusDayFilter = "all" | "daily" | "weekly" | "monthly" | "onetime";
type RowTask = { id: string };
type Appointment = { id: string; title: string; dueDate?: string | Date | null; dueTime?: string | null };
type Goal = { id: string; title: string; targetPoints: number; currentPoints: number; contributionAmount?: number | null; contributionPeriod?: "weekly" | "monthly" | null };
type RewardPreview = { id: string; title: string; pointThreshold: number } | null;

type Props<T extends RowTask> = {
  openTasks: T[];
  pendingTasks: T[];
  approvedTasks: T[];
  renderRow: (task: T) => ReactNode;
  filter: FokusDayFilter;
  onFilterChange: (f: FokusDayFilter) => void;
  appointments: Appointment[];
  todayKey: string;
  goal: Goal | null;
  reward: RewardPreview;
  points: number;
  onRequestReward: () => void;
};

const FILTERS: FokusDayFilter[] = ["all", "daily", "weekly", "monthly", "onetime"];

/** Collapsible summary (native disclosure semantics via button + region). */
function Summary<T extends RowTask>({ tone, label, tasks, renderRow, testId }: { tone: "pending" | "approved"; label: string; tasks: T[]; renderRow: (t: T) => ReactNode; testId: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (tasks.length === 0) return null;
  return (
    <div className="fk-sum" data-testid={testId}>
      <button type="button" className="fk-sum-head" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
        {tone === "pending" ? <span className="fk-sum-dot" aria-hidden="true" /> : <span className="fk-sum-check" aria-hidden="true"><Check className="h-3 w-3" /></span>}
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
  const pct = p.goal ? Math.min(1, p.goal.currentPoints / Math.max(1, p.goal.targetPoints)) : 0;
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
        <section className="fk-dcard" aria-labelledby="fk-day-tasks">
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

          {p.openTasks.length === 0 ? (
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

          <div className="fk-sums">
            <Summary tone="pending" label={t("fokus.m.waiting")} tasks={p.pendingTasks} renderRow={p.renderRow} testId="fokus-day-pending" />
            <Summary tone="approved" label={t("fokus.m.approved")} tasks={p.approvedTasks} renderRow={p.renderRow} testId="fokus-day-approved" />
          </div>
          <Link href={fokusMemberHref("tasks")} className="fk-mlink" data-testid="link-fokus-all-tasks">
            {t("fokus.m.allTasks")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        <section className="fk-dcard" aria-labelledby="fk-day-rewards">
          <h2 id="fk-day-rewards" className="fk-dtitle">{t("fokus.m.navRewards")}</h2>
          {p.reward ? (
            <div className="fk-reward">
              <span className="fk-reward-icon" aria-hidden="true"><Gift className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="fk-row-title"><span>{p.reward.title}</span></p>
                <p className="fk-row-meta">
                  {t("fokus.m.pointsShort", { count: p.reward.pointThreshold })}
                  {" · "}
                  {p.points >= p.reward.pointThreshold ? t("fokus.m.redeemable") : t("fokus.m.pointsMissing", { count: p.reward.pointThreshold - p.points })}
                </p>
              </div>
              <Link href={fokusMemberHref("rewards")} className="fk-mlink" data-testid="link-fokus-reward-preview">
                {t("fokus.m.view")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <p className="fk-muted">{t("fokus.m.noRewards")}</p>
          )}
          <div className="fk-reward-links">
            <Link href={fokusMemberHref("rewards")} className="fk-mlink" data-testid="link-fokus-my-rewards">{t("fokus.m.myRewards")}</Link>
            <span className="fk-sep" aria-hidden="true" />
            <button type="button" className="fk-mlink" onClick={p.onRequestReward} data-testid="button-fokus-request-reward">{t("fokus.m.requestReward")}</button>
          </div>
        </section>
      </div>

      <div className="fk-day-side">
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

        <section className="fk-dcard" aria-labelledby="fk-day-goal">
          <h2 id="fk-day-goal" className="fk-dtitle">{t("fokus.sharedGoal")}</h2>
          {p.goal ? (
            <>
              <p className="fk-goal-title">{p.goal.title}</p>
              <div className="fk-progress" role="progressbar" aria-valuemin={0} aria-valuemax={p.goal.targetPoints} aria-valuenow={p.goal.currentPoints} aria-label={p.goal.title}>
                <span style={{ transform: `scaleX(${pct})` }} />
              </div>
              <p className="fk-goal-nums">{p.goal.currentPoints.toLocaleString(i18n.language)} / {t("fokus.m.pointsShort", { count: p.goal.targetPoints })}</p>
              {!!p.goal.contributionAmount && (
                <p className="fk-muted">
                  {p.goal.contributionPeriod === "monthly"
                    ? t("fokus.m.contributionMonthly", { count: p.goal.contributionAmount })
                    : t("fokus.m.contributionWeekly", { count: p.goal.contributionAmount })}
                </p>
              )}
            </>
          ) : (
            <p className="fk-muted">{t("fokus.noGoal")}</p>
          )}
          <Link href={fokusMemberHref("community")} className="fk-mlink" data-testid="link-fokus-member-goal">
            {t("fokus.m.toGoal")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
}
