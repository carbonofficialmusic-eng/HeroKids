import { Link, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { BarChart3, CalendarDays, CheckCircle2, ClipboardList, Gift, Home, ListOrdered, MessageCircle, Mountain, ShoppingCart, Settings, Star, Users } from "lucide-react";
import { FokusAvatar } from "./fokus-avatar";

type Props = {
  approvals: number;
  memberName?: string;
  memberColor?: string;
};

/** Care-team navigation. Every entry routes to an existing, fully working page. */
export function FokusCareSidebar({ approvals, memberName, memberColor }: Props) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const items = [
    { href: "/dashboard", icon: Home, label: t("fokus.overview") },
    { href: "/tasks", icon: ClipboardList, label: t("fokus.tasksRoutines") },
    { href: "/approvals", icon: CheckCircle2, label: t("fokus.approvals"), count: approvals },
    { href: "/rewards-board", icon: Gift, label: t("fokus.rewards") },
    { href: "/family-goals", icon: Mountain, label: t("fokus.groupGoals") },
    { href: "/polls", icon: BarChart3, label: t("fokus.polls") },
    { href: "/calendar", icon: CalendarDays, label: t("fokus.calendar") },
    { href: "/chat", icon: MessageCircle, label: t("fokus.chat") },
    { href: "/tasks#section-all-tasks", icon: ShoppingCart, label: t("fokus.shoppingInTasks") },
    { href: "/leaderboard", icon: ListOrdered, label: t("fokus.ranking") },
    { href: "/settings", icon: Users, label: t("fokus.members") },
    { href: "/achievements", icon: Star, label: t("fokus.bonus") },
  ];
  return (
    <aside className="fk-sidebar" aria-label={t("fokus.careNav")}>
      <div className="fk-sidebar-brand">
        <span className="fk-sidebar-logo">Little Champs</span>
        <span className="fk-sidebar-badge">{t("fokus.badge")}</span>
      </div>
      <nav className="fk-sidebar-nav">
        {items.map(({ href, icon: Icon, label, count }) => (
          <Link
            key={href}
            href={href}
            className="fk-sidebar-link"
            aria-current={location === href ? "page" : undefined}
            data-testid={`link-fokus-nav-${href.replace(/[^a-z]/g, "")}`}
          >
            <Icon className="h-[1.1rem] w-[1.1rem] shrink-0" aria-hidden="true" />
            <span className="flex-1 truncate">{label}</span>
            {!!count && <span className="fk-count">{count}</span>}
          </Link>
        ))}
      </nav>
      <div className="fk-sidebar-foot">
        <Link href="/settings" className="fk-sidebar-link" data-testid="link-fokus-nav-settings">
          <Settings className="h-[1.1rem] w-[1.1rem]" aria-hidden="true" />
          <span>{t("fokus.settings")}</span>
        </Link>
        <div className="fk-sidebar-user">
          <FokusAvatar name={memberName} color={memberColor} size="sm" />
          <span className="truncate">{memberName} · {t("fokus.care")}</span>
        </div>
      </div>
    </aside>
  );
}
