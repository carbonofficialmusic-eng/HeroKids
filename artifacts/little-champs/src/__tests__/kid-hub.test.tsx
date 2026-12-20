// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { KidHubBackBar, KidHubHome, parseKidHubView } from "../components/kid-hub-home";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: string | { defaultValue?: string }) => {
      if (key === "kidDashboard.available") return "verfügbar";
      if (key === "kidDashboard.totalEarned") return "total verdient";
      if (key === "kidDashboard.tasks") return "Aufgaben";
      if (key === "kidDashboard.rewards") return "Belohnungen";
      return typeof opts === "string" ? opts : opts?.defaultValue ?? key;
    },
  }),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const baseProps = {
  memberId: "kid-1",
  starsFound: 6,
  totalPoints: 45,
  totalEarned: 305,
  showMinigames: true,
  openTasksCount: 3,
  pendingTasksCount: 2,
  totalRewardsCount: 4,
  redeemableRewardsCount: 1,
  onSelectView: vi.fn(),
};

describe("KidHubHome phone launcher", () => {
  it("renders status row + Aufgaben and Belohnungen hero buttons only", () => {
    const onSelectView = vi.fn();
    render(<KidHubHome {...baseProps} onSelectView={onSelectView} />);

    const pointsTile = screen.getByTestId("kid-hub-stat-points");
    expect(pointsTile.textContent).toContain("45");
    expect(pointsTile.textContent).toContain("verfügbar");
    expect(pointsTile.textContent).toContain("305");
    expect(pointsTile.textContent).toContain("total verdient");

    fireEvent.click(screen.getByTestId("kid-hub-tile-tasks"));
    expect(onSelectView).toHaveBeenCalledWith("tasks");

    expect(screen.getByTestId("kid-hub-tile-rewards")).toBeTruthy();
    expect(screen.queryByTestId("kid-hub-tile-treasure")).toBeNull();
    expect(screen.queryByTestId("kid-hub-tile-pinboard")).toBeNull();
  });

  it("hides games pill when minigames are disabled or 0 unlocked", () => {
    const { rerender } = render(<KidHubHome {...baseProps} showMinigames={false} />);
    expect(screen.queryByTestId("link-minigames-header-pill")).toBeNull();

    rerender(<KidHubHome {...baseProps} showMinigames={true} starsFound={1} />);
    expect(screen.queryByTestId("link-minigames-header-pill")).toBeNull();

    rerender(<KidHubHome {...baseProps} showMinigames={true} starsFound={2} />);
    expect(screen.getByTestId("link-minigames-header-pill").textContent).toContain("1/12");
  });

  it("parses URL query views safely and renders the back bar", () => {
    expect(parseKidHubView("?view=tasks")).toBe("tasks");
    expect(parseKidHubView("?view=unknown")).toBe("home");
    expect(parseKidHubView("")).toBe("home");

    const onBack = vi.fn();
    render(<KidHubBackBar onBack={onBack} />);
    fireEvent.click(screen.getByTestId("button-kid-hub-back"));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
