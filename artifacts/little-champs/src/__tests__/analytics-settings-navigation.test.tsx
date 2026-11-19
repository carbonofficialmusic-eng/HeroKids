// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import i18n from "@/i18n";

const query = vi.hoisted(() => ({
  data: undefined as unknown,
  error: null as Error | null,
  isLoading: false,
}));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "analytics-test" } }) }));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => query }));
vi.mock("recharts", () => ({
  LineChart: () => null, Line: () => null, XAxis: () => null,
  YAxis: () => null, CartesianGrid: () => null, Tooltip: () => null,
  ResponsiveContainer: () => null,
}));

import Analytics from "@/pages/analytics";

beforeEach(async () => {
  await i18n.changeLanguage("de");
  query.data = undefined;
  query.error = null;
  query.isLoading = false;
});
afterEach(cleanup);

it.each(["loading", "restricted", "error", "empty", "loaded"])(
  "keeps the settings header and return link in the %s state",
  state => {
    if (state === "loading") query.isLoading = true;
    if (state === "restricted") query.error = new Error("Family tier required");
    if (state === "error") query.error = new Error("Network unavailable");
    if (state === "loaded") query.data = {
      completionRate: 0, pointsTrend: [], topPerformers: [], recentActivity: [],
      stats: { totalPoints: 0, totalMembers: 1, totalTasksCompleted: 0, totalTasksAssigned: 0 },
    };
    render(<Analytics />);
    const link = screen.getByTestId("button-back-settings");
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("/settings");
    expect(link.textContent).toContain(i18n.t("settings.v2.pageTitle"));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(i18n.t("dashboard.analytics"));
    expect(screen.getByTestId("page-analytics").className).toContain("max-w-5xl");
    expect(screen.queryByTestId("button-back-dashboard")).toBeNull();
  },
);
