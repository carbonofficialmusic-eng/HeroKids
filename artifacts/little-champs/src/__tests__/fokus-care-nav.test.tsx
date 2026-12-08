// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { CARE_PRIMARY_NAV, currentCareView } from "../components/fokus/fokus-care-nav";
import { FokusCareMobileNav } from "../components/fokus/fokus-care-mobile-nav";
import { careDayTaskState, groupCareDayTasks, type CareDayTask } from "../components/fokus/fokus-care-day-tasks";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
afterEach(cleanup);

describe("shared parent and child hierarchy", () => {
  it("has the same four areas with parent destinations", () => {
    expect(CARE_PRIMARY_NAV.map(item => item.view)).toEqual(["day", "tasks", "rewards", "community"]);
    expect(CARE_PRIMARY_NAV.map(item => item.href)).toEqual(["/dashboard", "/tasks", "/dashboard?view=rewards", "/dashboard?view=community"]);
  });
  it.each([
    ["/dashboard", "", "day"], ["/dashboard", "view=rewards", "rewards"],
    ["/dashboard", "view=community", "community"], ["/approvals", "", "tasks"],
    ["/calendar", "", "tasks"], ["/rewards-board", "", "rewards"],
    ["/family-goals", "", "community"], ["/chat", "", "community"],
    ["/polls", "", "community"], ["/settings", "", null],
  ])("groups %s %s under %s", (path, search, expected) => {
    expect(currentCareView(path!, search!)).toBe(expected);
  });
  it("renders four tabs without More or a horizontally scrolling menu", () => {
    const mem = memoryLocation({ path: "/dashboard", searchPath: "view=rewards" });
    render(<Router hook={mem.hook} searchHook={mem.searchHook}><FokusCareMobileNav approvals={4} /></Router>);
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByTestId("link-fokus-care-mobile-rewards").getAttribute("aria-current")).toBe("page");
    expect(screen.getByTestId("link-fokus-care-mobile-tasks").textContent).toContain("4");
  });
  it("reserves a four-column safe-area-aware bottom bar on mobile only", () => {
    const css = readFileSync("src/components/fokus/fokus-care-mobile-nav.css", "utf8");
    expect(css).toContain("repeat(4, minmax(0, 1fr))");
    expect(css).toContain("position: fixed");
    expect(css).toContain("env(safe-area-inset-bottom)");
    expect(css).toContain("@media (max-width: 1023px)");
  });
});

describe("parent day task grouping", () => {
  const base = { id: "task", status: "active", dueDate: null, nextAvailableDate: null } as CareDayTask;
  it("keeps a team pending until all participants are approved", () => {
    expect(careDayTaskState({ ...base, assignedMemberCompletions: [{ status: "approved", hasCompleted: true }, { status: "pending" }] })).toBe("pending");
    expect(careDayTaskState({ ...base, assignedMemberCompletions: [{ status: "approved", hasCompleted: true }, { status: null, hasCompleted: false }] })).toBe("open");
    expect(careDayTaskState({ ...base, assignedMemberCompletions: [{ status: "approved", hasCompleted: true }] })).toBe("approved");
  });
  it("keeps a multi-member task open for the current parent while another participant is pending", () => {
    const task = {
      ...base,
      recurrence: "daily",
      dailyTarget: 2,
      assignedMemberCompletions: [
        { memberId: "mama", status: null, hasCompleted: false, dailyProgress: 0 },
        { memberId: "namiko", status: "pending", hasCompleted: false, dailyProgress: 2 },
        { memberId: "papa", status: "approved", hasCompleted: true, dailyProgress: 2 },
      ],
    } as CareDayTask;
    expect(careDayTaskState(task, "mama")).toBe("open");
    expect(careDayTaskState(task, "papa")).toBe("pending");
  });
  it("keeps appointments outside the task groups and recurring approvals visible", () => {
    const groups = groupCareDayTasks([
      base,
      { ...base, id: "pending", memberCompletionStatus: "pending" },
      { ...base, id: "approved", status: "completed", nextAvailableDate: new Date() },
      { ...base, id: "appointment", dueDate: "2026-12-01" },
    ]);
    expect(groups.open.map(task => task.id)).toEqual(["task"]);
    expect(groups.pending.map(task => task.id)).toEqual(["pending"]);
    expect(groups.approved.map(task => task.id)).toEqual(["approved"]);
  });
});
