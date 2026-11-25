import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { FokusAvatar } from "./fokus-avatar";
import { FokusMemberTabs, type FokusMemberView } from "./fokus-member-nav";

type Props = {
  memberName: string;
  memberColor?: string | null;
  groupName: string;
  points: number;
  totalEarned: number;
  /** Real header actions (notification bell, profile menu incl. profile switch). */
  actions: ReactNode;
  badges?: Partial<Record<FokusMemberView, boolean>>;
  /** Sub-page title (replaces the greeting) and optional back link. */
  title?: string;
  back?: ReactNode;
  children: ReactNode;
};

/**
 * Fokus member frame: petrol sidebar (desktop), compact greeting + points header,
 * bottom tab bar (mobile, in normal flow at the end of the viewport — nothing
 * else is fixed on top of content).
 */
export function FokusMemberShell({ memberName, memberColor, groupName, points, totalEarned, actions, badges, title, back, children }: Props) {
  const { t, i18n } = useTranslation();
  const date = new Intl.DateTimeFormat(i18n.language, { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  return (
    <div className="fk-mshell" data-testid="fokus-member-shell">
      <aside className="fk-mside" aria-label={t("fokus.memberNav")}>
        <div className="fk-mside-brand">
          <span className="fk-sidebar-logo">Little Champs</span>
          <span className="fk-sidebar-badge">{t("fokus.badge")}</span>
        </div>
        <nav className="fk-mside-nav">
          <FokusMemberTabs layout="sidebar" badges={badges} />
        </nav>
        <div className="fk-mside-user">
          <FokusAvatar name={memberName} color={memberColor} size="sm" />
          <span className="truncate">{memberName}</span>
        </div>
      </aside>

      <div className="fk-mmain">
        <header className="fk-mhead">
          <div className="min-w-0">
            <p className="fk-mhead-group" data-testid="text-fokus-group">{groupName}</p>
            {back}
            {title
              ? <h1 className="fk-mhead-hello" data-testid="text-fokus-page-title">{title}</h1>
              : <h1 className="fk-mhead-hello" data-testid="text-fokus-hello">{t("fokus.hello", { name: memberName })}</h1>}
            {!title && <p className="fk-mhead-date">{date}</p>}
          </div>
          <div className="fk-mhead-right">
            <div className="fk-mpoints" data-testid="fokus-member-points">
              <p>
                <span className="fk-mpoints-value" data-testid="text-total-points">{points.toLocaleString(i18n.language)}</span>{" "}
                <span className="fk-mpoints-label">{t("fokus.m.pointsAvailable")}</span>
              </p>
              <p className="fk-mpoints-sub" data-testid="text-total-earned">{t("fokus.m.totalEarned", { count: totalEarned, formatted: totalEarned.toLocaleString(i18n.language) })}</p>
            </div>
            <div className="fk-mhead-actions">{actions}</div>
          </div>
        </header>
        <main className="fk-mcontent">{children}</main>
        <nav className="fk-mtabbar" aria-label={t("fokus.memberNav")} data-testid="nav-fokus-member-board">
          <FokusMemberTabs layout="tabbar" badges={badges} />
        </nav>
      </div>
    </div>
  );
}
