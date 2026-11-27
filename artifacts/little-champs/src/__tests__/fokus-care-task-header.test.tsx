// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const openNewTask = vi.hoisted(() => vi.fn());
const pending = vi.hoisted(() => ({
  data: { count: 0 } as { count: number } | undefined,
  isLoading: false,
  isError: false,
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@tanstack/react-query", () => ({
  useQuery: ({ queryKey }: { queryKey: string[] }) => queryKey[0] === "/api/tasks/pending-count"
    ? pending
    : ({ data: [], isLoading: false, isError: false, refetch: vi.fn() }),
}));
vi.mock("../components/fokus/fokus-care-frame", () => ({
  FokusCareFrame: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
  useFokusCare: () => ({ member: { id: "parent" }, openNewTask }),
}));
vi.mock("@/components/task-card", () => ({ TaskCard: () => null }));

import { FokusCareTasks } from "../components/fokus/fokus-care-tasks";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  Object.assign(pending, { data: { count: 0 }, isLoading: false, isError: false });
});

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

it.each([
  { count: 0, isLoading: false, isError: false, expected: "0" },
  { count: 4, isLoading: false, isError: false, expected: "4" },
  { count: undefined, isLoading: true, isError: false, expected: "–" },
  { count: undefined, isLoading: false, isError: true, expected: "!" },
])("shows approval count $expected just like Mein Tag", ({ count, isLoading, isError, expected }) => {
  Object.assign(pending, { data: count === undefined ? undefined : { count }, isLoading, isError });
  render(<FokusCareTasks />);
  const badge = screen.getByTestId("fokus-tasks-approvals-count");
  expect(badge.textContent).toBe(expected);
  expect(badge.classList.contains("fk-count")).toBe(true);
  expect(screen.getByTestId("link-fokus-tasks-approvals").contains(badge)).toBe(true);
});
