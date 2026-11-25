import { Link, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { CalendarDays, Gift, MessageCircle, Mountain, Sun } from "lucide-react";
import { useFokus } from "@/hooks/use-fokus";

const ITEMS = [
  { href: "/kid-dashboard", icon: Sun, key: "fokus.today" },
  { href: "/my-rewards", icon: Gift, key: "fokus.rewards" },
  { href: "/family-goals", icon: Mountain, key: "fokus.group" },
  { href: "/calendar", icon: CalendarDays, key: "fokus.calendar" },
  { href: "/chat", icon: MessageCircle, key: "fokus.chat" },
] as const;

/** Reduced bottom navigation for members in Fokus. Every item is an existing route. */
export function FokusMemberNav() {
  const { t } = useTranslation();
  const { active, role } = useFokus();
  const [location] = useLocation();
  if (!active || role !== "child") return null;
  return (
    <nav className="fk-member-nav" aria-label={t("fokus.memberNav")} data-testid="nav-fokus-member">
      {ITEMS.map(({ href, icon: Icon, key }) => {
        const current = location === href;
        return (
          <Link key={href} href={href} className="fk-member-nav-item" aria-current={current ? "page" : undefined} data-testid={`link-fokus-${href.slice(1)}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
            <span>{t(key)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
