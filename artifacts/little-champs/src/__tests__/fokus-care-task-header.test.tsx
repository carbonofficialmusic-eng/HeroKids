// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const openNewTask = vi.hoisted(() => vi.fn());
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: [], isLoading: false, isError: false, refetch: vi.fn() }),
}));
vi.mock("../components/fokus/fokus-care-frame", () => ({
  FokusCareFrame: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
  useFokusCare: () => ({ member: { id: "parent" }, openNewTask }),
}));
vi.mock("@/components/task-card", () => ({ TaskCard: () => null }));

import { FokusCareTasks } from "../components/fokus/fokus-care-tasks";

afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("keeps creation and approvals beneath All Tasks without calendar or explanation", () => {
  render(<FokusCareTasks />);
  const heading = screen.getByRole("heading", { name: "fokus.m.allTasksTitle" });
  const actions = heading.parentElement?.nextElementSibling;
  const create = screen.getByTestId("button-fokus-tasks-add");
  const approvals = screen.getByTestId("link-fokus-tasks-approvals");
  expect(actions?.contains(create)).toBe(true);
  expect(actions?.contains(approvals)).toBe(true);
  expect(approvals.getAttribute("href")).toBe("/approvals");
  expect(screen.queryByTestId("link-fokus-tasks-calendar")).toBeNull();
  expect(screen.queryByText("fokus.m.careTasksListIntro")).toBeNull();
  fireEvent.click(create);
  expect(openNewTask).toHaveBeenCalledTimes(1);
});
