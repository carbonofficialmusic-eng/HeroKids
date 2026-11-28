import type { ReactNode } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { useTranslation } from "react-i18next";
import { Settings } from "lucide-react";
import { FokusAvatar } from "./fokus-avatar";
import { CARE_PRIMARY_NAV, currentCareView } from "./fokus-care-nav";

type Props = {
  approvals: number;
  memberName?: string;
  memberColor?: string;
  profile?: ReactNode;
};

/** Care-team navigation. Every entry routes to an existing, fully working page. */
export function FokusCareSidebar({ approvals, memberName, memberColor, profile }: Props) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const search = useSearch();
  const current = currentCareView(location, search);
  return (
    <aside className="fk-sidebar" aria-label={t("fokus.careNav")}>
      <div className="fk-sidebar-brand">
        <div className="fk-brand-identity">
          {profile}
          <span className="fk-sidebar-logo">Little Champs</span>
        </div>
        <span className="fk-sidebar-badge">{t("fokus.badge")}</span>
      </div>
      <nav className="fk-sidebar-nav">
        {CARE_PRIMARY_NAV.map(({ view, href, icon: Icon, key }) => (
          <Link
            key={href}
            href={href}
            className="fk-sidebar-link"
            aria-current={current === view ? "page" : undefined}
            data-testid={`link-fokus-nav-${view === "day" ? "dashboard" : view}`}
          >
            <Icon className="h-[1.1rem] w-[1.1rem] shrink-0" aria-hidden="true" />
            <span className="flex-1 truncate">{t(key)}</span>
            {view === "tasks" && approvals > 0 && <span className="fk-count">{approvals}</span>}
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
