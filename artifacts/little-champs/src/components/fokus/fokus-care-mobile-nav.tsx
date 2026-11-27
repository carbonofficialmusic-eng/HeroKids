import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Link, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { BarChart3, CalendarDays, ChevronRight, ListOrdered, MessageCircle, MoreHorizontal, Mountain, Settings, X } from "lucide-react";
import { IOS_CARE_TABS } from "./fokus-ios";
import "./fokus-care-mobile-nav.css";

export const CARE_MOBILE_MORE = [
  { href: "/family-goals", icon: Mountain, key: "fokus.groupGoals" },
  { href: "/polls", icon: BarChart3, key: "fokus.polls" },
  { href: "/calendar", icon: CalendarDays, key: "fokus.calendar" },
  { href: "/chat", icon: MessageCircle, key: "fokus.chat" },
  { href: "/leaderboard", icon: ListOrdered, key: "fokus.ranking" },
  { href: "/settings", icon: Settings, key: "fokus.settings" },
];

/** Mobile web care navigation, matching the member board's bottom tabs. */
export function FokusCareMobileNav({ approvals }: { approvals: number }) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [location]);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);
  const moreActive = CARE_MOBILE_MORE.some(item => item.href === location);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <nav className="fk-care-mobile-nav" aria-label={t("fokus.careNav")} data-testid="nav-fokus-care-mobile">
        <ul className="fk-mtab-list">
          {IOS_CARE_TABS.map(({ href, icon: Icon, key }) => (
            <li key={href}>
              <Link href={href} className="fk-mtab-link" aria-current={location === href ? "page" : undefined}
                data-testid={`link-fokus-care-mobile-${href.slice(1)}`}>
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t(key)}</span>
                {href === "/approvals" && approvals > 0 && <span className="fk-care-nav-count">{approvals}</span>}
              </Link>
            </li>
          ))}
          <li>
            <Dialog.Trigger asChild>
              <button type="button" className="fk-mtab-link" aria-current={moreActive ? "page" : undefined} data-testid="button-fokus-care-mobile-more">
                <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
                <span>{t("fokus.iosNav.more")}</span>
              </button>
            </Dialog.Trigger>
          </li>
        </ul>
      </nav>
      <Dialog.Portal>
        <Dialog.Overlay className="fk-care-nav-overlay" />
        <Dialog.Content className="fk-care-nav-sheet" aria-describedby={undefined} data-testid="sheet-fokus-care-mobile">
          <div className="fk-care-nav-sheet-head">
            <Dialog.Title className="fk-h2">{t("fokus.iosNav.moreTitle")}</Dialog.Title>
            <Dialog.Close asChild>
              <button type="button" className="fk-icon-btn" aria-label={t("fokus.iosNav.close")}><X className="h-5 w-5" aria-hidden="true" /></button>
            </Dialog.Close>
          </div>
          <ul>
            {CARE_MOBILE_MORE.map(({ href, icon: Icon, key }) => (
              <li key={href}>
                <Link href={href} className="fk-care-nav-more-link" aria-current={location === href ? "page" : undefined} onClick={() => setOpen(false)}>
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{t(key)}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
