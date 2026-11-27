import { Link, useLocation, useSearch } from "wouter";
import { useTranslation } from "react-i18next";
import { Gift, Home, ListChecks, MessageCircle, Users } from "lucide-react";
import { useFokus } from "@/hooks/use-fokus";
import { fokusMemberHref, parseFokusMemberView, type FokusMemberView } from "./fokus-member-nav";
import { CARE_PRIMARY_NAV, currentCareView } from "./fokus-care-nav";

/** True only for native iOS Fokus (flag provided by FokusProvider). */
export function useFokusIos(): boolean {
  return !!useFokus().ios;
}

type Icon = typeof Home;
export type IosTabItem = { id: string; href: string; icon: Icon; label: string; badge?: boolean; count?: number };

export const IOS_MEMBER_TABS: { view: FokusMemberView; icon: Icon }[] = [
  { view: "day", icon: Home },
  { view: "tasks", icon: ListChecks },
  { view: "rewards", icon: Gift },
  { view: "community", icon: Users },
];
export const IOS_CARE_TABS = CARE_PRIMARY_NAV;

/** Four main areas plus a direct Chat link; no duplicate More menu. */
export function FokusIosTabBar({ tabs, activeId }: { tabs: IosTabItem[]; activeId: string | null }) {
  const { t } = useTranslation();
  return (
    <nav className="fki-tabbar" aria-label={t("fokus.memberNav")} data-testid="nav-fokus-ios">
      <ul>
        {tabs.map(({ id, href, icon: I, label, badge, count }) => (
          <li key={id}>
            <Link href={href} className="fki-tab" aria-current={id === activeId ? "page" : undefined} data-testid={`link-fokus-ios-${id}`}>
              <I className="h-[22px] w-[22px]" aria-hidden="true" />
              <span>{label}</span>
              {!!count && <span className="fki-count">{count}</span>}
              {badge && !count && <span className="fki-dot" aria-hidden="true" />}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Member iOS navigation: four main areas and Chat. */
export function FokusIosMemberTabBar({ badges }: { badges?: Partial<Record<FokusMemberView, boolean>> }) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const search = useSearch();
  const activeId = location === "/chat" ? "chat"
    : location === "/kid-dashboard" ? parseFokusMemberView(search)
    : location === "/tasks" ? "tasks"
    : ["/my-rewards", "/rewards-board", "/active-rewards", "/my-achievements"].includes(location) ? "rewards"
    : ["/family-goals", "/polls", "/leaderboard"].includes(location) ? "community"
    : null;
  const tabs: IosTabItem[] = IOS_MEMBER_TABS.map(({ view, icon }) => ({ id: view, href: fokusMemberHref(view), icon, label: t(`fokus.iosNav.${view}`), badge: badges?.[view] }));
  tabs.push({ id: "chat", href: "/chat", icon: MessageCircle, label: t("fokus.m.chat") });
  return <FokusIosTabBar tabs={tabs} activeId={activeId} />;
}

/** Care iOS navigation; creation and settings retain their existing section links. */
export function FokusIosCareTabBar({ approvals }: { approvals: number }) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const search = useSearch();
  const activeId = location === "/chat" ? "chat" : currentCareView(location, search);
  const tabs: IosTabItem[] = IOS_CARE_TABS.map(({ view, href, icon }) => ({ id: view, href, icon, label: t(`fokus.iosNav.${view}`), count: view === "tasks" ? approvals : undefined }));
  tabs.push({ id: "chat", href: "/chat", icon: MessageCircle, label: t("fokus.m.chat") });
  return <FokusIosTabBar tabs={tabs} activeId={activeId} />;
}
