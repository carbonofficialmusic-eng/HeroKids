/**
 * Fokus route contract. Pure, testable decision of what an internal URL shows
 * while Fokus is active. Fokus off / native never consults this table.
 *
 * - "self":     the route renders its own Fokus frame (care overview, tasks, polls, member board)
 * - "frame":    an existing page rendered content-only inside the role's Fokus frame
 * - "redirect": a game alias or collectible route, normalized to its calm counterpart
 */
export type FokusRole = "parent" | "child";
export type FokusRouteResolution =
  | { kind: "self" }
  | { kind: "frame"; titleKey: string; backTo?: string }
  | { kind: "redirect"; to: string };

export const FOKUS_HOME: Record<FokusRole, string> = { parent: "/dashboard", child: "/kid-dashboard" };
export const FOKUS_TASKS_PATH = "/tasks";

/** Pages shown content-only inside the Fokus frame, with their header title. */
export const FOKUS_FRAMED_PAGES: Record<string, string> = {
  "/approvals": "fokus.approvals",
  "/rewards-board": "fokus.rewards",
  "/my-rewards": "fokus.m.myRewards",
  "/active-rewards": "fokus.rewards",
  "/family-goals": "fokus.groupGoals",
  "/calendar": "fokus.calendar",
  "/chat": "fokus.chat",
  "/settings": "fokus.settings",
  "/achievements": "fokus.bonus",
  "/my-achievements": "fokus.bonus",
  "/account": "fokus.route.account",
  "/pricing": "fokus.route.pricing",
  "/analytics": "fokus.route.analytics",
  "/link-device": "fokus.route.linkDevice",
  "/privacy": "fokus.route.privacy",
  "/impressum": "fokus.route.impressum",
  "/terms": "fokus.route.terms",
  "/contact": "fokus.route.contact",
  "/admin": "fokus.route.admin",
};

/** Game-only or legacy aliases. Never render the game dashboard in Fokus. */
function aliasFor(path: string, search: string, role: FokusRole, hash: string): string | null {
  const home = FOKUS_HOME[role];
  const q = search ? `?${search.replace(/^\?/, "")}` : "";
  // Old task deep links (#task-<id>) from home dashboards: the row lives on /tasks.
  if ((path === "/dashboard" || path === "/kid-dashboard") && /^#task-[\w-]+$/.test(hash)) {
    const params = new URLSearchParams(search);
    params.delete("view");
    const rest = params.toString();
    return `${FOKUS_TASKS_PATH}${rest ? `?${rest}` : ""}${hash}`;
  }
  // Both roles keep the pinboard in Mein Tag. Normalize old community links.
  if (path === home && hash === "#pinboard" && new URLSearchParams(search).has("view")) {
    const params = new URLSearchParams(search);
    params.delete("view");
    return `${home}${params.size ? `?${params}` : ""}#pinboard`;
  }
  switch (path) {
    case "/rewards":
      return role === "parent" ? "/rewards-board" : "/kid-dashboard?view=rewards";
    case "/leaderboard":
      // Parents get the real ranking page; members see it in their community view.
      return role === "parent" ? null : "/kid-dashboard?view=community";
    case "/kid-dashboard-old":
    case "/skins":
    case "/skins-gallery":
    case "/ios-test":
      return home;
    case "/tasks":
      return null;
    case "/dashboard":
      return role === "child" ? `/kid-dashboard${q}` : null;
    case "/kid-dashboard": {
      if (role === "parent") return `/dashboard${hash === "#pinboard" ? "#pinboard" : ""}`;
      return new URLSearchParams(search).get("view") === "tasks" ? `${FOKUS_TASKS_PATH}${hash}` : null;
    }
    case "/polls":
      return role === "child" ? "/kid-dashboard?view=community" : null;
  }
  if (path.startsWith("/ios-test/")) return home;
  return null;
}

/** Parent-only pages (existing ProtectedRoute semantics): children go home, never gain rights. */
const PARENT_ONLY = new Set(["/settings", "/achievements", "/approvals", "/analytics", "/leaderboard", "/admin"]);

export function resolveFokusRoute(path: string, search: string, role: FokusRole, hash = ""): FokusRouteResolution {
  const clean = path.length > 1 ? path.replace(/\/+$/, "") : path;
  const alias = aliasFor(clean, search, role, hash);
  if (alias) return { kind: "redirect", to: alias };
  if (clean === "/dashboard" || clean === "/kid-dashboard" || clean === FOKUS_TASKS_PATH || clean === "/polls" || clean === "/leaderboard") return { kind: "self" };
  if (role === "child" && PARENT_ONLY.has(clean)) return { kind: "redirect", to: FOKUS_HOME.child };
  const titleKey = FOKUS_FRAMED_PAGES[clean];
  if (titleKey) return { kind: "frame", titleKey, backTo: backFor(clean, role) };
  // Unknown internal routes never expose a legacy page in Fokus.
  return { kind: "redirect", to: FOKUS_HOME[role] };
}

/** Meaningful parent destination for the frame's back link (null = top level in nav). */
function backFor(path: string, role: FokusRole): string | undefined {
  if (path === "/analytics" || path === "/link-device") return role === "parent" ? "/settings" : FOKUS_HOME.child;
  if (path === "/pricing" || path === "/account") return role === "parent" ? "/settings" : FOKUS_HOME.child;
  if (["/privacy", "/impressum", "/terms", "/contact", "/admin"].includes(path)) return role === "parent" ? "/settings" : FOKUS_HOME.child;
  if (path === "/active-rewards") return role === "parent" ? "/rewards-board" : "/kid-dashboard?view=rewards";
  if (role === "child" && (path === "/my-rewards" || path === "/rewards-board" || path === "/my-achievements")) return "/kid-dashboard?view=rewards";
  if (role === "child" && (path === "/chat" || path === "/family-goals")) return "/kid-dashboard?view=community";
  if (role === "child" && path === "/calendar") return FOKUS_TASKS_PATH;
  if (role === "parent" && ["/approvals", "/calendar"].includes(path)) return FOKUS_TASKS_PATH;
  if (role === "parent" && ["/rewards-board", "/my-rewards", "/active-rewards", "/my-achievements"].includes(path)) return "/dashboard?view=rewards";
  if (role === "parent" && ["/chat", "/family-goals"].includes(path)) return "/dashboard?view=community";
  return undefined;
}

/** Every internal target the Fokus chrome links to; tests assert none escapes to a game page. */
export const FOKUS_CARE_NAV_TARGETS = ["/dashboard", "/tasks", "/approvals", "/rewards-board", "/family-goals", "/polls", "/calendar", "/chat", "/settings", "/achievements", "/leaderboard"];
