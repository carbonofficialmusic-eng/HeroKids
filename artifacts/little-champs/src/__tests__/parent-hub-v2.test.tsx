// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ParentHubV2Home } from "../components/parent-hub-v2-home";

const mockLegacyFinale = vi.hoisted(() => ({
  status: null as { winner?: { memberId: string } | null } | null,
}));

vi.mock("@/hooks/useLegacyFinale", () => ({
  useLegacyFinaleStatus: () => ({ data: mockLegacyFinale.status }),
  isLegacyWinner: (
    data: { winner?: { memberId: string } | null } | null | undefined,
    memberId: string | number | null | undefined,
  ) => Boolean(data?.winner?.memberId && memberId != null && String(data.winner.memberId) === String(memberId)),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: string | { count?: number; defaultValue?: string }) => {
      if (typeof opts === "string") return opts;
      return opts?.defaultValue ?? key;
    },
  }),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  mockLegacyFinale.status = null;
});

const baseProps = {
  memberId: "parent-riewert",
  displayName: "Riewert",
  memberColor: "#0ea5e9",
  activeSkinId: "raccoon-boy",
  avatarUrl: null,
  useCustomAvatar: false,
  starsFound: 48,
  totalPoints: 260,
  totalEarned: 260,
  showMinigames: true,
  showLeaderboard: true,
  pendingTaskApprovalsCount: 3,
  pendingRewardsCount: 1,
  totalPendingApprovalsCount: 3,
  onEditProfile: vi.fn(),
  onSelectView: vi.fn(),
  onCreateTask: vi.fn(),
  onCreateReward: vi.fn(),
  onSendPoints: vi.fn(),
};

describe("ParentHubV2Home smartphone redesign (Variant 2)", () => {
  it("keeps hero tile main area and + create buttons strictly separate with no nested HTML buttons", () => {
    const onSelectView = vi.fn();
    const onCreateTask = vi.fn();
    const onCreateReward = vi.fn();

    render(
      <ParentHubV2Home
        {...baseProps}
        onSelectView={onSelectView}
        onCreateTask={onCreateTask}
        onCreateReward={onCreateReward}
      />,
    );

    const taskTile = screen.getByTestId("parent-hub-v2-tile-tasks");
    const addTaskBtn = screen.getByTestId("parent-hub-v2-add-task");
    const rewardTile = screen.getByTestId("parent-hub-v2-tile-rewards");
    const addRewardBtn = screen.getByTestId("parent-hub-v2-add-reward");

    // Verify no nested <button> elements
    expect(taskTile.contains(addTaskBtn)).toBe(false);
    expect(addTaskBtn.contains(taskTile)).toBe(false);
    expect(rewardTile.contains(addRewardBtn)).toBe(false);
    expect(addRewardBtn.contains(rewardTile)).toBe(false);

    // Clicking + Aufgabe triggers ONLY onCreateTask, never onSelectView
    fireEvent.click(addTaskBtn);
    expect(onCreateTask).toHaveBeenCalledTimes(1);
    expect(onSelectView).not.toHaveBeenCalled();

    // Clicking + Belohnung triggers ONLY onCreateReward, never onSelectView
    fireEvent.click(addRewardBtn);
    expect(onCreateReward).toHaveBeenCalledTimes(1);
    expect(onSelectView).not.toHaveBeenCalled();

    // Clicking main hero tiles opens tasks / rewards management sub-views
    fireEvent.click(taskTile);
    fireEvent.click(rewardTile);
    expect(onSelectView.mock.calls.map((c) => c[0])).toEqual(["tasks", "rewards"]);
  });

  it("displays dynamic badges on Tasks, Rewards, and Approvals, and hides them at 0", () => {
    const { rerender } = render(<ParentHubV2Home {...baseProps} />);
    expect(screen.getByTestId("parent-hub-v2-badge-tasks").textContent).toBe("3");
    expect(screen.getByTestId("parent-hub-v2-badge-rewards").textContent).toBe("1");
    expect(screen.getByTestId("parent-hub-v2-approvals-badge").textContent).toBe("3");
    expect(screen.queryByTestId("parent-hub-v2-tile-chat")).toBeNull();
    expect(screen.getByTestId("parent-hub-v2-tile-approvals").getAttribute("href")).toBe("/approvals");

    rerender(
      <ParentHubV2Home
        {...baseProps}
        pendingTaskApprovalsCount={0}
        pendingRewardsCount={0}
        totalPendingApprovalsCount={0}
      />,
    );
    expect(screen.queryByTestId("parent-hub-v2-badge-tasks")).toBeNull();
    expect(screen.queryByTestId("parent-hub-v2-badge-rewards")).toBeNull();
    expect(screen.queryByTestId("parent-hub-v2-approvals-badge")).toBeNull();
  });

  it("routes quick actions (Punkte senden, Familienziele) and auto-reflows secondary tiles without gaps", () => {
    const onSendPoints = vi.fn();
    const onSelectView = vi.fn();
    const { rerender } = render(
      <ParentHubV2Home
        {...baseProps}
        onSendPoints={onSendPoints}
        onSelectView={onSelectView}
        showLeaderboard={true}
      />,
    );

    fireEvent.click(screen.getByTestId("parent-hub-v2-send-points"));
    expect(onSendPoints).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("parent-hub-v2-family-goals").getAttribute("href")).toBe("/family-goals");

    // 3 visible secondary tiles (Pinnwand, Bestenliste, Bonus) -> grid-cols-3; no chat or treasure tiles
    expect(screen.getByTestId("parent-hub-v2-bottom-row").className).toContain("grid-cols-3");
    expect(screen.queryByTestId("parent-hub-v2-tile-treasure")).toBeNull();

    fireEvent.click(screen.getByTestId("parent-hub-v2-tile-pinboard"));
    fireEvent.click(screen.getByTestId("parent-hub-v2-tile-leaderboard"));
    expect(onSelectView.mock.calls.map((c) => c[0])).toEqual(["pinboard", "leaderboard"]);

    // Hide leaderboard -> reflows cleanly to grid-cols-2 (Pinnwand + Bonus)
    rerender(
      <ParentHubV2Home
        {...baseProps}
        showLeaderboard={false}
      />,
    );
    expect(screen.getByTestId("parent-hub-v2-bottom-row").className).toContain("grid-cols-2");
  });

  it("supports Legacy Gold cutout, winner medal, and conditional minigames counter", () => {
    mockLegacyFinale.status = { winner: { memberId: "parent-riewert" } };
    const { rerender } = render(
      <ParentHubV2Home
        {...baseProps}
        activeSkinId="shield-blaze"
        showMinigames={true}
        starsFound={48}
      />,
    );

    expect(screen.getByTestId("legacy-gold-parent-hub-v2-cutout").getAttribute("data-skin")).toBe("shield-blaze");
    expect(screen.getByTestId("parent-hub-v2-winner-medal-parent-riewert")).toBeTruthy();
    expect(screen.getByTestId("parent-hub-v2-counters").className).toContain("grid-cols-3");

    rerender(
      <ParentHubV2Home
        {...baseProps}
        activeSkinId="shield-blaze"
        showMinigames={false}
      />,
    );
    expect(screen.queryByTestId("parent-hub-v2-stat-games")).toBeNull();
    expect(screen.getByTestId("parent-hub-v2-counters").className).toContain("grid-cols-2");
  });

  it("renders Mitmachen glass card directly above Genehmigungen when shared rewards exist", () => {
    const onJoinReward = vi.fn();
    const { rerender } = render(<ParentHubV2Home {...baseProps} joinableRewards={[]} />);
    expect(screen.queryByTestId("parent-hub-v2-join-section")).toBeNull();

    rerender(
      <ParentHubV2Home
        {...baseProps}
        onJoinReward={onJoinReward}
        joinableRewards={[
          {
            id: "shared-p1",
            rewardTitle: "Kinoabend",
            rewardDescription: "Gemeinsam ins Kino mit Popcorn",
            initiatorName: "Juri",
            originalPointsSpent: 400,
            pointsPerPerson: 200,
            participantCount: 1,
            hasJoined: false,
            canAfford: true,
          },
        ]}
      />,
    );

    const joinSection = screen.getByTestId("parent-hub-v2-join-section");
    const approvalsTile = screen.getByTestId("parent-hub-v2-tile-approvals");
    expect(
      Boolean(joinSection.compareDocumentPosition(approvalsTile) & Node.DOCUMENT_POSITION_FOLLOWING),
    ).toBe(true);

    fireEvent.click(screen.getByTestId("button-parent-v2-join-info-shared-p1"));
    expect(screen.getByTestId("text-parent-v2-join-info-description").textContent).toBe(
      "Gemeinsam ins Kino mit Popcorn",
    );

    fireEvent.click(screen.getByTestId("button-parent-v2-join-shared-p1"));
    expect(onJoinReward).toHaveBeenCalledWith("shared-p1");

    // Still shown with "Nicht genug Punkte" disabled notice when member cannot afford it
    rerender(
      <ParentHubV2Home
        {...baseProps}
        onJoinReward={onJoinReward}
        joinableRewards={[
          {
            id: "shared-p2",
            rewardTitle: "Freizeitpark",
            rewardDescription: null,
            initiatorName: "Juri",
            originalPointsSpent: 1000,
            pointsPerPerson: 500,
            participantCount: 1,
            hasJoined: false,
            canAfford: false,
          },
        ]}
      />,
    );
    const disabledBtn = screen.getByTestId("button-parent-v2-join-shared-p2") as HTMLButtonElement;
    expect(disabledBtn.disabled).toBe(true);
    expect(disabledBtn.textContent).toBe("Nicht genug Punkte");
  });

  it("exposes all 9 dashboard onboarding tour spotlight targets on ParentHubV2Home", () => {
    const { container } = render(<ParentHubV2Home {...baseProps} />);
    const expectedTourKeys = [
      "tour-add-task",
      "tour-add-reward",
      "tour-approvals",
      "tour-rewards-board",
      "tour-skins",
      "tour-pinboard",
      "tour-bonus-rewards",
      "tour-family-goals",
      "tour-send-points",
    ];
    for (const key of expectedTourKeys) {
      expect(container.querySelector(`[data-tour="${key}"]`)).not.toBeNull();
    }
  });
});
