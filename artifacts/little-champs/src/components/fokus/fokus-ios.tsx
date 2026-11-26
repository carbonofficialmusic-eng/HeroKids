import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Link, useLocation, useSearch } from "wouter";
import { useTranslation } from "react-i18next";
import { BarChart3, CalendarDays, CheckCircle2, ChevronRight, ClipboardList, Gift, Home, ListChecks, ListOrdered, MessageCircle, MoreHorizontal, Mountain, Plus, Send, Settings, ShoppingCart, Star, Target, Users, X } from "lucide-react";
import { useFokus } from "@/hooks/use-fokus";
import { fokusMemberHref, parseFokusMemberView, type FokusMemberView } from "./fokus-member-nav";

/** True only for native iOS Fokus (flag provided by FokusProvider). */
export function useFokusIos(): boolean {
  return !!useFokus().ios;
}

type Icon = typeof Home;
export type IosTabItem = { id: string; href: string; icon: Icon; label: string; badge?: boolean; count?: number };
export type IosMoreLink = { href: string; icon: Icon; label: string };
export type IosMoreAction = { id: string; icon: Icon; label: string; run: () => void };

/** Member: four destinations plus Mehr. All targets are framed member routes. */
export const IOS_MEMBER_TABS: { view: FokusMemberView; icon: Icon }[] = [
  { view: "day", icon: Home },
  { view: "tasks", icon: ListChecks },
  { view: "rewards", icon: Gift },
  { view: "community", icon: Users },
];
export const IOS_MEMBER_MORE: { href: string; icon: Icon; key: string }[] = [
  { href: "/calendar", icon: CalendarDays, key: "fokus.iosNav.calendar" },
  { href: "/chat", icon: MessageCircle, key: "fokus.iosNav.chat" },
  { href: "/family-goals", icon: Target, key: "fokus.iosNav.goals" },
  { href: "/active-rewards", icon: Gift, key: "fokus.iosNav.activeRewards" },
];

/** Care: same destinations as the web care sidebar, split into tabs + Mehr. */
export const IOS_CARE_TABS: { href: string; icon: Icon; key: string }[] = [
  { href: "/dashboard", icon: Home, key: "fokus.overview" },
  { href: "/tasks", icon: ClipboardList, key: "fokus.iosNav.tasks" },
  { href: "/approvals", icon: CheckCircle2, key: "fokus.approvals" },
  { href: "/rewards-board", icon: Gift, key: "fokus.rewards" },
];
export const IOS_CARE_MORE: { href: string; icon: Icon; key: string }[] = [
  { href: "/family-goals", icon: Mountain, key: "fokus.groupGoals" },
  { href: "/polls", icon: BarChart3, key: "fokus.polls" },
  { href: "/calendar", icon: CalendarDays, key: "fokus.calendar" },
  { href: "/chat", icon: MessageCircle, key: "fokus.chat" },
  { href: "/tasks#section-all-tasks", icon: ShoppingCart, key: "fokus.shoppingInTasks" },
  { href: "/leaderboard", icon: ListOrdered, key: "fokus.ranking" },
  { href: "/settings", icon: Users, key: "fokus.members" },
  { href: "/achievements", icon: Star, key: "fokus.bonus" },
  { href: "/settings", icon: Settings, key: "fokus.settings" },
];
export const IOS_CARE_ACTION_ICONS = { newTask: Plus, sendPoints: Send, addReward: Gift };

const testIdFor = (href: string) => href.replace(/[^a-z]/g, "");

/**
 * Shared native iOS tab bar with five slots and a "Mehr" sheet. The sheet only
 * holds links and frame actions; header actions (bell, profile) stay single in the top bar.
 */
export function FokusIosTabBar({ tabs, more, actions = [], activeId, moreActive }: { tabs: IosTabItem[]; more: IosMoreLink[]; actions?: IosMoreAction[]; activeId: string | null; moreActive?: boolean }) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const openingAction = useRef(false);
  useEffect(() => { setOpen(false); }, [location]);
  const run = (fn: () => void) => { openingAction.current = true; setOpen(false); fn(); };
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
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
          <li>
            <Dialog.Trigger asChild><button type="button" className="fki-tab" aria-current={moreActive ? "page" : undefined} data-testid="button-fokus-ios-more">
              <MoreHorizontal className="h-[22px] w-[22px]" aria-hidden="true" />
              <span>{t("fokus.iosNav.more")}</span>
            </button></Dialog.Trigger>
          </li>
        </ul>
      </nav>
      <Dialog.Portal>
        <div className="fki-sheet-wrap">
          <Dialog.Overlay className="fki-sheet-scrim" data-testid="overlay-fokus-ios-more" />
          <Dialog.Content className="fki-sheet" aria-modal="true" aria-describedby={undefined} data-testid="sheet-fokus-ios-more" onCloseAutoFocus={(event) => {
            if (openingAction.current) {
              event.preventDefault();
              openingAction.current = false;
            }
          }}>
            <div className="fki-sheet-head">
              <Dialog.Title asChild><h2>{t("fokus.iosNav.moreTitle")}</h2></Dialog.Title>
              <button type="button" className="fki-icon-btn" onClick={() => setOpen(false)} aria-label={t("fokus.iosNav.close")} data-testid="button-fokus-ios-more-close">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {actions.length > 0 && (
              <div className="fki-quick">
                {actions.map(({ id, icon: I, label, run: fn }) => (
                  <button key={id} type="button" className="fki-quick-btn" onClick={() => run(fn)} data-testid={`button-fokus-ios-action-${id}`}>
                    <I className="h-5 w-5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            )}
            <ul className="fki-more-list">
              {more.map(({ href, icon: I, label }, i) => (
                <li key={`${href}-${i}`}>
                  <Link href={href} className="fki-more-link" onClick={() => setOpen(false)} data-testid={`link-fokus-ios-more-${testIdFor(href)}-${i}`}>
                    <I className="h-5 w-5" aria-hidden="true" />
                    <span className="flex-1">{label}</span>
                    <ChevronRight className="h-4 w-4 opacity-50" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Member iOS navigation (Heute, Aufgaben, Belohnungen, Gruppe, Mehr). */
export function FokusIosMemberTabBar({ badges }: { badges?: Partial<Record<FokusMemberView, boolean>> }) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const search = useSearch();
  const activeId = location === "/kid-dashboard" ? parseFokusMemberView(search)
    : location === "/tasks" ? "tasks"
    : ["/my-rewards", "/rewards-board", "/my-achievements"].includes(location) ? "rewards"
    : null;
  const tabs = IOS_MEMBER_TABS.map(({ view, icon }) => ({ id: view, href: fokusMemberHref(view), icon, label: t(`fokus.iosNav.${view}`), badge: badges?.[view] }));
  const more = IOS_MEMBER_MORE.map(({ href, icon, key }) => ({ href, icon, label: t(key) }));
  return <FokusIosTabBar tabs={tabs} more={more} activeId={activeId} moreActive={IOS_MEMBER_MORE.some((m) => m.href === location)} />;
}

/** Care iOS navigation: every web sidebar destination plus real frame actions. */
export function FokusIosCareTabBar({ approvals, actions }: { approvals: number; actions: IosMoreAction[] }) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const tab = IOS_CARE_TABS.find((x) => x.href === location);
  const activeId = tab ? testIdFor(tab.href) : null;
  const tabs = IOS_CARE_TABS.map(({ href, icon, key }) => ({ id: testIdFor(href), href, icon, label: t(key), count: href === "/approvals" ? approvals : undefined }));
  const more = IOS_CARE_MORE.map(({ href, icon, key }) => ({ href, icon, label: t(key) }));
  return <FokusIosTabBar tabs={tabs} more={more} actions={actions} activeId={activeId} moreActive={!tab && IOS_CARE_MORE.some((m) => m.href.split("#")[0] === location)} />;
}
