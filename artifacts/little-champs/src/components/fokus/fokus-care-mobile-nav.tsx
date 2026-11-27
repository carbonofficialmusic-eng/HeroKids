import { Link, useLocation, useSearch } from "wouter";
import { useTranslation } from "react-i18next";
import { CARE_PRIMARY_NAV, currentCareView } from "./fokus-care-nav";
import "./fokus-care-mobile-nav.css";

/** Same four mobile web tabs as the child board, preserving parent routes. */
export function FokusCareMobileNav({ approvals }: { approvals: number }) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const search = useSearch();
  const current = currentCareView(location, search);
  return (
    <nav className="fk-care-mobile-nav" aria-label={t("fokus.careNav")} data-testid="nav-fokus-care-mobile">
      <ul className="fk-mtab-list">
        {CARE_PRIMARY_NAV.map(({ view, href, icon: Icon, key }) => (
          <li key={view}>
            <Link href={href} className="fk-mtab-link" aria-current={current === view ? "page" : undefined}
              data-testid={`link-fokus-care-mobile-${view}`}>
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t(key)}</span>
              {view === "tasks" && approvals > 0 && <span className="fk-care-nav-count">{approvals}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
