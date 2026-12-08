// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (k: string) => k, i18n: { language: "de" } }),
}));

import { TaskCard } from "../components/task-card";
import { matchesFokusListFilter } from "../components/fokus/fokus-task-list";
import { selectCurrentCareTasks } from "../components/fokus/fokus-care-tasks";
import { applyOptimisticCompletion } from "../components/fokus/use-fokus-task-actions";

afterEach(cleanup);

const base: any = {
  id: "t1", title: "Fenster putzen", description: null, points: 15, recurrence: "daily", recurrenceDays: null,
  status: "active", requiresProof: false, requiresApproval: true, isSharedTask: false, sharedMemberIds: [],
  dueDate: null, dueTime: null, nextAvailableDate: null, memberHasCompleted: false, memberCompletionStatus: null,
};
const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

describe("care TaskCard fokus-row", () => {
  it("submits directly for an eligible member and exposes edit/delete without navigation", () => {
    const onComplete = vi.fn(); const onClick = vi.fn(); const onDelete = vi.fn();
    wrap(<TaskCard task={base} variant="fokus-row" currentMemberId="p1" onComplete={onComplete} onClick={onClick} onDelete={onDelete} />);
    expect(document.querySelector("a")).toBeNull();
    fireEvent.click(screen.getByTestId("button-fokus-submit-t1"));
    expect(onComplete).toHaveBeenCalledWith("t1");
    fireEvent.click(screen.getByTestId("button-fokus-edit-t1"));
    expect(onClick).toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("button-fokus-delete-t1"));
    expect(onDelete).toHaveBeenCalled();
  });
  it("never completes a task assigned only to someone else", () => {
    const task = { ...base, assignedMemberCompletions: [{ memberId: "kid", displayName: "Liv", hasCompleted: false, hasSubmitted: false, status: null }] };
    wrap(<TaskCard task={task} variant="fokus-row" currentMemberId="p1" onComplete={vi.fn()} />);
    expect(screen.queryByTestId("button-fokus-submit-t1")).toBeNull();
    expect(screen.getByTestId("fokus-task-row-t1").getAttribute("data-row-state")).toBe("unavailable");
  });
  it("shows pending submissions as waiting, not actionable", () => {
    const task = { ...base, memberCompletionStatus: "pending" };
    wrap(<TaskCard task={task} variant="fokus-row" currentMemberId="p1" onComplete={vi.fn()} />);
    expect(screen.queryByTestId("button-fokus-submit-t1")).toBeNull();
    expect(screen.getByTestId("fokus-task-row-t1").getAttribute("data-row-state")).toBe("pending");
  });
  it("keeps the current parent actionable when another assigned participant is pending approval", () => {
    const onComplete = vi.fn();
    const task = {
      ...base,
      dailyTarget: 2,
      assignedMemberCompletions: [
        { memberId: "p1", displayName: "Mama", hasCompleted: false, hasSubmitted: false, status: null, dailyProgress: 0 },
        { memberId: "kid", displayName: "Namiko", hasCompleted: false, hasSubmitted: true, status: "pending", dailyProgress: 2 },
        { memberId: "p2", displayName: "Papa", hasCompleted: true, hasSubmitted: true, status: "approved", dailyProgress: 2 },
      ],
    };
    wrap(<TaskCard task={task} variant="fokus-row" currentMemberId="p1" onComplete={onComplete} />);
    expect(screen.getByTestId("fokus-task-row-t1").getAttribute("data-row-state")).toBe("open");
    fireEvent.click(screen.getByTestId("button-fokus-submit-t1"));
    expect(onComplete).toHaveBeenCalledWith("t1");
  });
  it("does not offer a manual submit for shopping lists", () => {
    wrap(<TaskCard task={{ ...base, isShoppingList: true }} variant="fokus-row" currentMemberId="p1" onComplete={vi.fn()} />);
    expect(screen.queryByTestId("button-fokus-submit-t1")).toBeNull();
  });
});

describe("full current task list selection", () => {
  it("keeps appointments, future dated, waiting and recurring tasks; drops archived", () => {
    const tasks: any[] = [
      { ...base, id: "a", recurrence: "none", dueDate: "2025-03-12", dueTime: "15:00" },
      { ...base, id: "b", recurrence: "none", dueDate: "2025-03-20" },
      { ...base, id: "c", status: "pending_approval", recurrence: "none" },
      { ...base, id: "d", status: "completed", nextAvailableDate: "2025-03-11" },
      { ...base, id: "e", status: "archived" },
      { ...base, id: "f", isImportant: true },
      { ...base, id: "overdue", recurrence: "none", dueDate: "2025-03-09", dueTime: "10:00" },
    ];
    const g = selectCurrentCareTasks(tasks, []);
    const ids = [...g.appointments, ...g.important, ...g.regular].map((x) => x.id).sort();
    expect(ids).toEqual(["a", "b", "c", "d", "f", "overdue"]);
    expect(g.important.map((x) => x.id)).toEqual(["f"]);
  });
  it("filters by cadence only", () => {
    expect(matchesFokusListFilter({ recurrence: "weekdays" }, "daily")).toBe(true);
    expect(matchesFokusListFilter({ recurrence: "none" }, "onetime")).toBe(true);
    expect(matchesFokusListFilter({ recurrence: "none", recurrenceDays: 3 }, "onetime")).toBe(false);
    expect(matchesFokusListFilter({ recurrence: "weekly" }, "all")).toBe(true);
  });
  it("optimistically marks only the current member pending", () => {
    const task: any = { ...base, assignedMemberCompletions: [{ memberId: "p1", status: null }, { memberId: "kid", status: null }] };
    const [next]: any = applyOptimisticCompletion([task], "t1", "p1");
    expect(next.memberCompletionStatus).toBe("pending");
    expect(next.assignedMemberCompletions.map((m: any) => m.status)).toEqual(["pending", null]);
  });
});
