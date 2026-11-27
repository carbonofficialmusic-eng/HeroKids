import { Gift, Home, ListChecks, Users } from "lucide-react";
import type { FokusMemberView } from "./fokus-member-nav";
import { parseFokusMemberView } from "./fokus-member-nav";

/** The same four areas as the child board, with parent-owned destinations. */
export const CARE_PRIMARY_NAV = [
  { view: "day", href: "/dashboard", icon: Home, key: "fokus.m.navDay" },
  { view: "tasks", href: "/tasks", icon: ListChecks, key: "fokus.m.navTasks" },
  { view: "rewards", href: "/dashboard?view=rewards", icon: Gift, key: "fokus.m.navRewards" },
  { view: "community", href: "/dashboard?view=community", icon: Users, key: "fokus.m.navCommunity" },
] as const;

export function currentCareView(path: string, search = ""): FokusMemberView | null {
  if (path === "/dashboard") return parseFokusMemberView(search);
  if (["/tasks", "/approvals", "/calendar"].includes(path)) return "tasks";
  if (["/rewards-board", "/my-rewards", "/active-rewards", "/my-achievements"].includes(path)) return "rewards";
  if (["/family-goals", "/polls", "/chat", "/leaderboard"].includes(path)) return "community";
  return null;
}
