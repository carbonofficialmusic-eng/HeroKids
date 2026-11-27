// @vitest-environment jsdom
import type { ReactNode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "de" } }),
}));
vi.mock("@tanstack/react-query", () => ({
  useQuery: ({ queryKey }: { queryKey: string[] }) => ({
    data: queryKey[0].endsWith("pending-count") ? { count: 0 } : [],
    isLoading: false, isError: false, refetch: vi.fn(),
  }),
}));
vi.mock("../components/fokus/fokus-care-frame", () => ({
  FokusCareFrame: ({ children }: { children: ReactNode }) => <main>{children}</main>,
  useFokusCare: () => ({
    member: { id: "parent" }, members: [{ id: "child", displayName: "Child" }],
    family: { timezone: "Europe/Berlin" },
    openNewTask: vi.fn(), openAddReward: vi.fn(), openSendPoints: vi.fn(),
  }),
}));
vi.mock("@/components/task-card", () => ({ TaskCard: () => null }));
vi.mock("@/components/pinboard", () => ({ Pinboard: () => <div data-testid="pinboard-content" /> }));

import { FokusCareOverview } from "../components/fokus/fokus-care-overview";

afterEach(cleanup);

describe("Fokus parent overview", () => {
  it("omits the redundant member list while retaining tasks, goals, appointments and pinboard", () => {
    const location = memoryLocation({ path: "/dashboard" });
    render(<Router hook={location.hook}><FokusCareOverview /></Router>);
    expect(screen.queryByText("fokus.members")).toBeNull();
    expect(screen.queryByTestId("row-fokus-member-child")).toBeNull();
    for (const title of ["fokus.tasksToday", "fokus.goalsAndPolls", "fokus.nextAppointments"]) {
      expect(screen.getByRole("heading", { name: title })).toBeTruthy();
    }
    expect(screen.getByTestId("link-fokus-approvals-page")).toBeTruthy();
    expect(screen.getByTestId("pinboard-content")).toBeTruthy();
  });
  it("places appointments before tasks and keeps goals below tasks", () => {
    const location = memoryLocation({ path: "/dashboard" });
    render(<Router hook={location.hook}><FokusCareOverview /></Router>);
    const titles = screen.getAllByRole("heading").map(heading => heading.textContent);
    expect(titles.indexOf("fokus.nextAppointments")).toBeLessThan(titles.indexOf("fokus.tasksToday"));
    expect(titles.indexOf("fokus.tasksToday")).toBeLessThan(titles.indexOf("fokus.goalsAndPolls"));
    expect(screen.getAllByTestId("link-fokus-calendar")).toHaveLength(1);
  });
});
