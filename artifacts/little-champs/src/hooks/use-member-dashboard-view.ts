import { useCallback, useSyncExternalStore } from "react";

type DashboardView = "list" | "grid";
const changedEvent = "little-champs:member-dashboard-view";
const defaultView = (): DashboardView => "list";

export function memberDashboardViewKey(memberId: string) {
  return `herokids_dashboard_view:member:${memberId}`;
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(changedEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(changedEvent, onChange);
  };
}

/** Read the active profile synchronously; never write an old profile's view
 * into the new one during a member switch. Both dashboards share this preference. */
export function useMemberDashboardView(memberId: string | undefined) {
  const getSnapshot = useCallback((): DashboardView => {
    if (!memberId) return "list";
    return localStorage.getItem(memberDashboardViewKey(memberId)) === "grid" ? "grid" : "list";
  }, [memberId]);
  const view = useSyncExternalStore(subscribe, getSnapshot, defaultView);
  const setView = useCallback((next: DashboardView) => {
    if (!memberId) return;
    localStorage.setItem(memberDashboardViewKey(memberId), next);
    window.dispatchEvent(new Event(changedEvent));
  }, [memberId]);
  return [view, setView] as const;
}
