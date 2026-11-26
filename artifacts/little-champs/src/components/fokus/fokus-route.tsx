import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { useFokus } from "@/hooks/use-fokus";
import { AppLoadingScreen } from "@/components/app-loading-screen";
import { resolveFokusRoute } from "@/lib/fokus-route-contract";
import { FokusCareFrame } from "./fokus-care-frame";
import { FokusMemberFrame } from "./fokus-member-frame";
import { FokusEmbedProvider } from "./fokus-embed";

const readHash = () => typeof window === "undefined" ? "" : window.location.hash;
const emptyHash = () => "";
const ignoreHash = () => () => {};
function subscribeHash(onChange: () => void) {
  const events = ["hashchange", "popstate", "pushState", "replaceState"];
  events.forEach((name) => window.addEventListener(name, onChange));
  return () => events.forEach((name) => window.removeEventListener(name, onChange));
}

function FokusRedirect({ to }: { to: string }) {
  const [, navigate] = useLocation();
  useEffect(() => { navigate(to, { replace: true }); }, [to, navigate]);
  return <AppLoadingScreen />;
}

export function FokusBackLink({ to }: { to: string }) {
  const { t } = useTranslation();
  return (
    <Link href={to} className="fk-back" data-testid="link-fokus-back">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {t("common.back")}
    </Link>
  );
}

/**
 * Central Fokus route boundary. Fokus off (incl. native): renders `children`
 * exactly as before. Fokus on: the route contract decides between the route's
 * own Fokus view, a normalizing redirect, or the page content-only inside the
 * role's frame. Nothing renders while readiness is unresolved (no flash).
 */
export function FokusRoute({ children, fokus }: { children: ReactNode; fokus?: ReactNode }) {
  const { t } = useTranslation();
  const { active, ready, role } = useFokus();
  const [location] = useLocation();
  const search = useSearch();
  // Wouter's pathname snapshot does not change for notification/hash-only
  // navigation. Observe the fragment too, so these links use the same contract.
  const hash = useSyncExternalStore(active ? subscribeHash : ignoreHash, active ? readHash : emptyHash, emptyHash);
  if (!ready) return <AppLoadingScreen />;
  if (!active || !role) return <>{children}</>;
  const res = resolveFokusRoute(location, search, role, hash);
  if (res.kind === "redirect") return <FokusRedirect to={res.to} />;
  if (res.kind === "self") return <>{fokus ?? children}</>;
  const title = t(res.titleKey);
  const back = res.backTo ? <FokusBackLink to={res.backTo} /> : undefined;
  const content = <FokusEmbedProvider>{fokus ?? children}</FokusEmbedProvider>;
  if (role === "parent") {
    return (
      <FokusCareFrame title={title} subtitle="" back={back} testId={`fokus-page-${location.replace(/[^a-z-]/g, "") || "root"}`}>
        <div className="fk-embed fk-embed-care">{content}</div>
      </FokusCareFrame>
    );
  }
  return <FokusMemberFrame title={title} back={back}>{content}</FokusMemberFrame>;
}
