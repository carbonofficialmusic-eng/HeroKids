// @vitest-environment jsdom
import type { ReactNode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "de" } }),
}));
vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...await importOriginal<typeof import("@tanstack/react-query")>(),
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
vi.mock("../components/fokus/fokus-care-sections", () => ({
  FokusCareRewardsContent: () => <div data-testid="care-rewards-content" />,
  FokusCareCommunityContent: () => <div data-testid="care-community-content" />,
}));
vi.mock("../components/fokus/fokus-care-tasks", () => ({
  FokusCareTasks: () => <div data-testid="care-tasks-content" />,
}));

import { FokusCareOverview } from "../components/fokus/fokus-care-overview";

afterEach(cleanup);

describe("Fokus parent overview", () => {
  it("shares the child day structure without duplicate member, goal or reward sections", () => {
    const location = memoryLocation({ path: "/dashboard" });
    render(<Router hook={location.hook}><FokusCareOverview /></Router>);
    expect(screen.queryByText("fokus.members")).toBeNull();
    expect(screen.queryByTestId("row-fokus-member-child")).toBeNull();
    for (const title of ["fokus.m.tasksToday", "fokus.m.next", "pinboard.title"]) {
      expect(screen.getByRole("heading", { name: title })).toBeTruthy();
    }
    expect(screen.getByTestId("link-fokus-approvals-page")).toBeTruthy();
    expect(screen.getByTestId("pinboard-content")).toBeTruthy();
    expect(screen.queryByText("fokus.goalsAndPolls")).toBeNull();
    expect(screen.getByTestId("button-fokus-add-task")).toBeTruthy();
    expect(screen.queryByTestId("link-fokus-send-points")).toBeNull();
    expect(screen.getByTestId("link-fokus-add-reward").textContent).toBe("fokus.addReward");
    expect(screen.getByTestId("link-fokus-add-reward").classList.contains("fk-btn-primary")).toBe(true);
  });
  it("places appointments before tasks and pinboard last", () => {
    const location = memoryLocation({ path: "/dashboard" });
    render(<Router hook={location.hook}><FokusCareOverview /></Router>);
    const titles = screen.getAllByRole("heading").map(heading => heading.textContent);
    expect(titles.indexOf("fokus.m.next")).toBeLessThan(titles.indexOf("fokus.m.tasksToday"));
    expect(titles.at(-1)).toBe("pinboard.title");
    expect(screen.getAllByTestId("link-fokus-member-calendar")).toHaveLength(1);
  });
  it.each(["rewards", "community"])("opens the real parent %s section from the URL", view => {
    const location = memoryLocation({ path: "/dashboard", searchPath: `view=${view}` });
    render(<Router hook={location.hook} searchHook={location.searchHook}><FokusCareOverview /></Router>);
    expect(screen.getByTestId(`care-${view}-content`)).toBeTruthy();
    expect(screen.queryByTestId("fokus-member-day")).toBeNull();
  });
});
