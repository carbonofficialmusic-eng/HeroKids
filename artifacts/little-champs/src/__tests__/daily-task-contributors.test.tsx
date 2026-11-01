import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DailyTaskContributors, type DailyContributorTask } from "@/components/daily-task-contributors";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key === "tasks.points" ? "Punkte" : "Punkteanteile nach vollständiger Abgabe" }),
}));
const base: DailyContributorTask = {
  id: "task", recurrence: "daily", dailyTarget: 3,
  dailyContributors: [
    { memberId: "anna", memberName: "Anna", executions: 2, points: 20 },
    { memberId: "ben", memberName: "Ben", executions: 1, points: 10 },
  ],
};
describe("unassigned daily task contributors", () => {
  it.each([true, false])("shows all names, counts and saved point shares (compact=%s)", compact => {
    const html = renderToStaticMarkup(<DailyTaskContributors task={base} compact={compact} />);
    expect(html).toContain("Anna");
    expect(html).toContain("Ben");
    expect(html).toContain("20 Punkte");
    expect(html).toContain("10 Punkte");
    expect(html).not.toContain("nach vollständiger");
  });
  it("shows no invented points before final submission and preserves zero-point shares", () => {
    const partial = renderToStaticMarkup(<DailyTaskContributors task={{ ...base,
      dailyContributors: [{ ...base.dailyContributors![0], points: null, executions: 1 }],
    }} />);
    expect(partial).toContain("Punkteanteile nach vollständiger Abgabe");
    expect(partial).not.toContain("20 Punkte");
    expect(renderToStaticMarkup(<DailyTaskContributors task={{ ...base,
      dailyContributors: [{ ...base.dailyContributors![0], points: 0 }],
    }} />)).toContain("0 Punkte");
  });
  it.each([
    { recurrence: "none" }, { dailyTarget: 1 }, { isShoppingList: true },
    { assignedTo: "anna" }, { assignedMemberCompletions: [{}] },
    { sharedMemberCompletions: [{}] }, { isSharedTask: true, sharedMemberIds: ["anna"] },
    { dailyContributors: [] }, { dailyContributors: undefined },
  ])("does not change other task types: %j", changes => {
    expect(renderToStaticMarkup(<DailyTaskContributors task={{ ...base, ...changes }} />)).toBe("");
  });
  it("allows the unassigned legacy shared flag with no members", () => {
    expect(renderToStaticMarkup(<DailyTaskContributors task={{ ...base, isSharedTask: true, sharedMemberIds: [] }} />)).toContain("Anna");
  });
});
