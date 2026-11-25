import { useEffect, useRef } from "react";

/**
 * Deep links used by the Fokus overview into existing pages:
 *  - `?action=<name>` runs a registered handler once (e.g. open the real send-points dialog),
 *    then strips the parameter so reloads do not re-trigger it.
 *  - `#task-<id>` / `#section-<name>` scrolls to an element once it has rendered.
 * Works with wouter navigation (pushState) as well as hash changes. Presentation only.
 */
export function useFokusDeepLink(enabled: boolean, actions: Record<string, () => void> = {}) {
  const actionsRef = useRef(actions);
  actionsRef.current = actions;

  useEffect(() => {
    if (!enabled) return;
    let timer: number | undefined;

    const run = () => {
      const url = new URL(window.location.href);
      const action = url.searchParams.get("action");
      if (action && actionsRef.current[action]) {
        url.searchParams.delete("action");
        window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
        actionsRef.current[action]();
      }
      const id = decodeURIComponent(url.hash.slice(1));
      if (!/^((task|section)-[\w-]+|pinboard)$/.test(id)) return;
      window.clearInterval(timer);
      let tries = 0;
      timer = window.setInterval(() => {
        const el = document.getElementById(id);
        if (el || ++tries > 40) window.clearInterval(timer);
        if (!el) return;
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        el.classList.add("fk-target");
        window.setTimeout(() => el.classList.remove("fk-target"), 2400);
      }, 100);
    };

    run();
    const events = ["popstate", "pushState", "replaceState", "hashchange"];
    const onNav = () => window.setTimeout(run, 0);
    events.forEach((e) => window.addEventListener(e, onNav));
    return () => {
      window.clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, onNav));
    };
  }, [enabled]);
}
