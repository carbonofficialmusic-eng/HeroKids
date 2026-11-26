import { Link, useLocation, useSearch } from "wouter";
import { useTranslation } from "react-i18next";
import { Gift, Home, ListChecks, Users } from "lucide-react";
import { useFokus } from "@/hooks/use-fokus";
import { cn } from "@/lib/utils";

export type FokusMemberView = "day" | "tasks" | "rewards" | "community";
export const FOKUS_MEMBER_VIEWS: FokusMemberView[] = ["day", "tasks", "rewards", "community"];

/** View is URL-derived so reload, back and deep links work. Unknown values fall back to "day". */
export function parseFokusMemberView(search: string): FokusMemberView {
  const v = new URLSearchParams(search).get("view");
  return (FOKUS_MEMBER_VIEWS as string[]).includes(v ?? "") ? (v as FokusMemberView) : "day";
}
/** Canonical member destinations. Tasks is its own page: /tasks ("Aufgaben & Routinen"). */
export const fokusMemberHref = (view: FokusMemberView) =>
  view === "day" ? "/kid-dashboard" : view === "tasks" ? "/tasks" : `/kid-dashboard?view=${view}`;

const ITEMS: { view: FokusMemberView; icon: typeof Home; key: string }[] = [
  { view: "day", icon: Home, key: "fokus.m.navDay" },
  { view: "tasks", icon: ListChecks, key: "fokus.m.navTasks" },
  { view: "rewards", icon: Gift, key: "fokus.m.navRewards" },
  { view: "community", icon: Users, key: "fokus.m.navCommunity" },
];

/** Which hierarchy item a route belongs to (for pages outside the member board). */
function viewForLocation(location: string, search: string): FokusMemberView | null {
  if (location === "/kid-dashboard") return parseFokusMemberView(search);
  if (location === "/tasks" || location === "/calendar") return "tasks";
  if (["/my-rewards", "/active-rewards", "/rewards-board", "/my-achievements"].includes(location)) return "rewards";
  if (location === "/chat" || location === "/family-goals") return "community";
  return null;
}

/** The four-item member hierarchy. `layout` decides sidebar (vertical) or tab bar. */
export function FokusMemberTabs({ layout, badges }: { layout: "sidebar" | "tabbar"; badges?: Partial<Record<FokusMemberView, boolean>> }) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const search = useSearch();
  const current = viewForLocation(location, search);
  return (
    <ul className={layout === "sidebar" ? "fk-mnav-list" : "fk-mtab-list"}>
      {ITEMS.map(({ view, icon: Icon, key }) => (
        <li key={view}>
          <Link
            href={fokusMemberHref(view)}
            className={cn(layout === "sidebar" ? "fk-mnav-link" : "fk-mtab-link")}
            aria-current={current === view ? "page" : undefined}
            data-testid={`link-fokus-member-${view}`}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t(key)}</span>
            {badges?.[view] && <span className="fk-mnav-dot" aria-hidden="true" />}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * App-level member navigation for member pages outside the board (rewards, chat,
 * calendar, goals). On /kid-dashboard the member shell renders its own navigation.
 */
export function FokusMemberNav() {
  const { t } = useTranslation();
  const { active, role, ios } = useFokus();
  const [location] = useLocation();
  if (!active || role !== "child" || location === "/kid-dashboard") return null;
  // Native iOS: framed member pages already render the shell's five-tab bar.
  if (ios) return null;
  return (
    <nav className="fk-mtabbar fk-mtabbar-global" aria-label={t("fokus.memberNav")} data-testid="nav-fokus-member">
      <FokusMemberTabs layout="tabbar" />
    </nav>
  );
}
