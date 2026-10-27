// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const state = vi.hoisted(() => ({
  role: "parent",
  goals: [] as Record<string, unknown>[],
  mutate: vi.fn(),
}));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "test-user" } }) }));
vi.mock("@/hooks/useWebSocket", () => ({ useWebSocket: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/components/family-goal-dialog", () => ({ FamilyGoalDialog: () => null }));
vi.mock("@/lib/queryClient", () => ({ apiRequest: vi.fn(), queryClient: { invalidateQueries: vi.fn(), setQueryData: vi.fn() } }));
vi.mock("@tanstack/react-query", () => ({
  useQuery: ({ queryKey }: { queryKey: string[] }) => {
    const data = queryKey[0] === "/api/family-members/current"
      ? { id: "test-member", role: state.role, familyName: "test-family", totalPoints: 500 }
      : queryKey[0] === "/api/family-goals" ? state.goals
      : queryKey[0] === "/api/families/current" ? { subscriptionTier: "family" }
      : queryKey[0] === "/api/family-goals/all-contributions" ? {}
      : [];
    return { data, isLoading: false };
  },
  useMutation: () => ({ mutate: state.mutate, isPending: false }),
}));
import FamilyGoals from "@/pages/family-goals";

function goal(id: string, isActive = true) {
  return {
    id, isActive, title: `Ziel ${id}`, iconEmoji: "🎯", targetPoints: 1000, currentPoints: 100,
    contributionPeriod: "weekly", contributionAmount: 50, contributions: [],
    currentPeriod: "2026-W44", completedAt: isActive ? null : "2026-10-26T12:00:00Z",
  };
}
beforeEach(async () => {
  await i18n.changeLanguage("de");
  state.role = "parent";
  state.goals = [goal("1"), goal("2"), goal("3"), goal("4"), goal("completed", false)];
  state.mutate.mockClear();
});
afterEach(cleanup);

it.each(["parent", "child"])("keeps all goals and completed goals, with role-correct controls for %s", role => {
  state.role = role;
  render(<FamilyGoals />);
  expect(screen.getByTestId("family-goals-active-list").children).toHaveLength(4);
  expect(screen.getByTestId("card-completed-goal-completed")).toBeTruthy();
  expect(screen.getAllByTestId(/^button-contribute-/)).toHaveLength(4);
  expect(screen.queryAllByTestId(/^button-edit-goal-/)).toHaveLength(role === "parent" ? 4 : 0);
  expect(screen.queryAllByTestId(/^button-delete-goal-/)).toHaveLength(role === "parent" ? 4 : 0);
  expect(!!screen.queryByTestId("button-create-goal")).toBe(role === "parent");
  expect(screen.getByTestId("button-back-family-goals").getAttribute("href"))
    .toBe(role === "parent" ? "/dashboard" : "/kid-dashboard");
});

it("continues to show progress, current-period contributions and point restrictions", () => {
  state.goals[0].contributions = [{ id: "contribution", memberId: "test-member" }];
  state.goals[1].contributionAmount = 600;
  render(<FamilyGoals />);
  expect(screen.queryByTestId("button-contribute-1")).toBeNull();
  expect((screen.getByTestId("button-contribute-2") as HTMLButtonElement).disabled).toBe(true);
  expect((screen.getByTestId("button-contribute-3") as HTMLButtonElement).disabled).toBe(false);
  expect(screen.getAllByRole("progressbar")).toHaveLength(4);
});

it("collapses polls and all goals independently through their heading buttons", () => {
  render(<FamilyGoals />);
  const polls = screen.getByTestId("toggle-family-polls");
  const goals = screen.getByTestId("toggle-family-goals");
  expect(polls.getAttribute("aria-expanded")).toBe("true");
  expect(goals.getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByTestId("count-family-polls").textContent).toBe("0");
  expect(screen.getByTestId("count-family-goals").textContent).toBe("5");
  expect(screen.getByTestId("count-family-polls").parentElement?.textContent).toContain("Abstimmungen");
  expect(screen.getByTestId("count-family-goals").parentElement?.textContent).toContain("Ziele");
  expect(goals.className).toContain("border-white/10");
  const arrow = goals.querySelector(".lc-family-section-arrow")!;
  expect(arrow.tagName.toLowerCase()).toBe("svg");
  expect(arrow.getAttribute("class")).toContain("group-data-[state=closed]:-rotate-90");
  expect(arrow.getAttribute("class")).not.toMatch(/bg-card|border-border|rounded-lg/);
  fireEvent.click(polls);
  expect(polls.getAttribute("aria-expanded")).toBe("false");
  expect(goals.getAttribute("aria-expanded")).toBe("true");
  expect(screen.queryByTestId("section-family-polls-overview")).toBeNull();
  expect(screen.getByTestId("card-goal-1")).toBeTruthy();
  fireEvent.click(goals);
  expect(goals.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByTestId("card-goal-1")).toBeNull();
  expect(screen.queryByTestId("card-completed-goal-completed")).toBeNull();
  expect(screen.getByTestId("count-family-goals").textContent).toBe("5");
  expect(screen.getByTestId("count-family-polls").textContent).toBe("0");
  fireEvent.click(polls);
  expect(screen.getByTestId("section-family-polls-overview")).toBeTruthy();
  expect(goals.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(goals);
  expect(screen.getByTestId("card-goal-1")).toBeTruthy();
  expect(screen.getByTestId("card-completed-goal-completed")).toBeTruthy();
});

it("uses an icon-only centered header in both themes, keeping card-layout styling light-only", () => {
  const { container } = render(<FamilyGoals />);
  expect(container.querySelector(".lc-family-goals-legacy-header")).toBeNull();
  const header = container.querySelector(".lc-family-goals-overview-header")!;
  expect(header.querySelector("h1")?.className).toBe("sr-only");
  expect(header.querySelectorAll("img")).toHaveLength(1);
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const css = readFileSync(path.resolve(dir, "../pages/family-goals-overview.css"), "utf8");
  expect(css).toMatch(/(?:^|\n)\.lc-family-goals-overview-header \{/);
  expect(css).toContain("grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr)");
  expect(css).toMatch(/\.lc-family-goals-overview-header > img \{\s*width: 10rem;\s*height: 10rem;/);
  expect(css).toContain("html:not(.dark) .lc-family-goals-grid {");
  expect(css).toContain("@media (orientation: landscape)");
  expect(css).toContain("grid-template-columns: repeat(2, minmax(0, 1fr))");
});
