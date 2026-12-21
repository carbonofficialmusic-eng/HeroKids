// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { KidHubV2Home } from "../components/kid-hub-v2-home";
import {
  countUnseenTreasureRedemptions,
  markTreasureRedemptionsSeen,
} from "../lib/treasure-seen";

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
      if (key === "kidDashboard.tasks") return "Aufgaben";
      if (key === "kidDashboard.rewards") return "Belohnungen";
      if (key === "kidDashboard.myRewards") return "Schatztruhe";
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
  memberId: "kid-juri",
  displayName: "Juri",
  memberColor: "#38bdf8",
  activeSkinId: "fox-girl",
  avatarUrl: null,
  useCustomAvatar: false,
  starsFound: 2,
  totalPoints: 1020,
  totalEarned: 1020,
  showMinigames: true,
  showLeaderboard: true,
  openTasksCount: 5,
  pendingTasksCount: 0,
  totalRewardsCount: 4,
  redeemableRewardsCount: 3,
  unseenTreasureCount: 1,
  openPollsCount: 0,
  onEditProfile: vi.fn(),
  onSelectView: vi.fn(),
};

describe("KidHubV2Home smartphone adventure hub", () => {
  it("uses transparent starter cutout for standard skins and opens profile edit on avatar tap", () => {
    const onEditProfile = vi.fn();
    render(<KidHubV2Home {...baseProps} onEditProfile={onEditProfile} />);

    const img = screen.getByTestId("img-kid-hub-v2-cutout") as HTMLImageElement;
    expect(img.src).toContain("/api/kid-starter-media/v1/fox-girl.webp");

    fireEvent.click(screen.getByTestId("button-kid-hub-v2-avatar"));
    expect(onEditProfile).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("text-kid-hub-v2-name").textContent).toBe("Juri");
  });

  it("renders Legacy Gold cutout with sheen wrapper, falls back on load error, and resets on skin change", () => {
    const { rerender } = render(<KidHubV2Home {...baseProps} activeSkinId="shield-blaze" />);
    const wrapper = screen.getByTestId("legacy-gold-kid-hub-v2-cutout");
    expect(wrapper.className).toContain("lc-legacy-gold");
    expect(wrapper.getAttribute("data-skin")).toBe("shield-blaze");
    const img = screen.getByTestId("img-kid-hub-v2-cutout") as HTMLImageElement;
    expect(img.src).toContain("/api/kid-starter-media/v1/shield-blaze.webp?v=legacy-gold-1");

    // Simulate image load error -> falls back to circular avatar
    fireEvent.error(img);
    expect(screen.queryByTestId("legacy-gold-kid-hub-v2-cutout")).toBeNull();
    expect(screen.getByTestId("avatar-kid-hub-v2-fallback")).toBeTruthy();

    // Switching to another Legacy skin resets error state
    rerender(<KidHubV2Home {...baseProps} activeSkinId="luna-beacon" />);
    expect(screen.getByTestId("legacy-gold-kid-hub-v2-cutout").getAttribute("data-skin")).toBe("luna-beacon");

    // Custom photo avatar stays in header only — large V2 board hero keeps the active skin cutout
    rerender(<KidHubV2Home {...baseProps} activeSkinId="luna-beacon" useCustomAvatar={true} avatarUrl="/uploads/me.png" />);
    expect(screen.getByTestId("legacy-gold-kid-hub-v2-cutout").getAttribute("data-skin")).toBe("luna-beacon");
    expect(screen.queryByTestId("avatar-kid-hub-v2-fallback")).toBeNull();
  });

  it("hides minigames counter and switches to 2 columns when disabled or 0 games unlocked", () => {
    const { rerender } = render(<KidHubV2Home {...baseProps} showMinigames={false} />);
    expect(screen.queryByTestId("kid-hub-v2-stat-games")).toBeNull();
    expect(screen.getByTestId("kid-hub-v2-counters").className).toContain("grid-cols-2");

    rerender(<KidHubV2Home {...baseProps} showMinigames={true} starsFound={1} />);
    expect(screen.queryByTestId("kid-hub-v2-stat-games")).toBeNull();

    rerender(<KidHubV2Home {...baseProps} showMinigames={true} starsFound={2} />);
    expect(screen.getByTestId("kid-hub-v2-stat-games").textContent).toContain("1/12");
    expect(screen.getByTestId("kid-hub-v2-counters").className).toContain("grid-cols-3");
  });

  it("shows Schatztruhe badge only when unseen purchases exist and routes bottom row + Tasks", () => {
    const onSelectView = vi.fn();
    const { rerender } = render(<KidHubV2Home {...baseProps} onSelectView={onSelectView} unseenTreasureCount={2} />);

    expect(screen.getByTestId("kid-hub-v2-treasure-badge").textContent).toBe("2");
    expect(screen.getByTestId("kid-hub-v2-bottom-row").className).toContain("grid-cols-4");
    expect(screen.getByTestId("kid-hub-v2-tile-bonus").getAttribute("href")).toBe("/my-achievements");

    fireEvent.click(screen.getByTestId("kid-hub-v2-tile-tasks"));
    fireEvent.click(screen.getByTestId("kid-hub-v2-tile-rewards"));
    fireEvent.click(screen.getByTestId("kid-hub-v2-tile-pinboard"));
    fireEvent.click(screen.getByTestId("kid-hub-v2-tile-leaderboard"));
    expect(onSelectView.mock.calls.map(c => c[0])).toEqual(["tasks", "rewards", "pinboard", "leaderboard"]);

    rerender(<KidHubV2Home {...baseProps} onSelectView={onSelectView} unseenTreasureCount={0} showLeaderboard={false} />);
    expect(screen.queryByTestId("kid-hub-v2-treasure-badge")).toBeNull();
    expect(screen.getByTestId("kid-hub-v2-bottom-row").className).toContain("grid-cols-3");
  });

  it("counts newly purchased unfulfilled rewards and clears badge after marking seen", () => {
    const redemptions = [
      { id: "r1", status: "pending" },
      { id: "r2", status: "approved" },
      { id: "r3", status: "completed" },
    ];
    expect(countUnseenTreasureRedemptions("kid-juri", redemptions)).toBe(2);

    markTreasureRedemptionsSeen("kid-juri", ["r1", "r2", "r3"]);
    expect(countUnseenTreasureRedemptions("kid-juri", redemptions)).toBe(0);

    // Buying a 3rd new reward increments count to 1
    expect(
      countUnseenTreasureRedemptions("kid-juri", [
        ...redemptions,
        { id: "r4", status: "pending" },
      ]),
    ).toBe(1);
  });

  it("renders Mitmachen glass card directly above Schatztruhe only when joinable rewards exist", () => {
    const onJoinReward = vi.fn();
    const { rerender } = render(<KidHubV2Home {...baseProps} joinableRewards={[]} />);
    expect(screen.queryByTestId("kid-hub-v2-join-section")).toBeNull();

    rerender(
      <KidHubV2Home
        {...baseProps}
        onJoinReward={onJoinReward}
        joinableRewards={[
          {
            id: "shared-1",
            rewardTitle: "Kinoabend",
            rewardDescription: "Mit Popcorn und freier Filmauswahl",
            initiatorName: "Liv",
            originalPointsSpent: 500,
            pointsPerPerson: 250,
            participantCount: 1,
            hasJoined: false,
            canAfford: true,
          },
        ]}
      />,
    );

    const joinSection = screen.getByTestId("kid-hub-v2-join-section");
    const treasureTile = screen.getByTestId("kid-hub-v2-tile-treasure");
    // Verify DOM order: Mitmachen comes directly before Schatztruhe
    expect(
      Boolean(joinSection.compareDocumentPosition(treasureTile) & Node.DOCUMENT_POSITION_FOLLOWING),
    ).toBe(true);

    // Info button appears when description exists and opens description dialog
    fireEvent.click(screen.getByTestId("button-v2-join-info-shared-1"));
    expect(screen.getByTestId("text-v2-join-info-description").textContent).toBe(
      "Mit Popcorn und freier Filmauswahl",
    );

    fireEvent.click(screen.getByTestId("button-v2-join-shared-1"));
    expect(onJoinReward).toHaveBeenCalledWith("shared-1");

    // Still shown with "Nicht genug Punkte" disabled notice when child cannot afford it
    rerender(
      <KidHubV2Home
        {...baseProps}
        onJoinReward={onJoinReward}
        joinableRewards={[
          {
            id: "shared-2",
            rewardTitle: "Freizeitpark",
            rewardDescription: null,
            initiatorName: "Liv",
            originalPointsSpent: 1000,
            pointsPerPerson: 500,
            participantCount: 1,
            hasJoined: false,
            canAfford: false,
          },
        ]}
      />,
    );
    const disabledBtn = screen.getByTestId("button-v2-join-shared-2") as HTMLButtonElement;
    expect(disabledBtn.disabled).toBe(true);
    expect(disabledBtn.textContent).toBe("Nicht genug Punkte");
  });

  it("renders the Legacy Finale winner medal on the right only for the matching winner memberId", () => {
    mockLegacyFinale.status = { winner: { memberId: "other-kid" } };
    const { rerender } = render(<KidHubV2Home {...baseProps} memberId="kid-juri" />);
    expect(screen.queryByTestId("kid-hub-v2-winner-medal-kid-juri")).toBeNull();

    mockLegacyFinale.status = { winner: { memberId: "kid-juri" } };
    rerender(<KidHubV2Home {...baseProps} memberId="kid-juri" activeSkinId="shield-blaze" />);
    const medalWrap = screen.getByTestId("kid-hub-v2-winner-medal-kid-juri");
    const medalImg = medalWrap.querySelector("img") as HTMLImageElement;
    expect(medalImg.src).toContain("/brand/legacy-winner-medal.webp");
    // Legacy Gold cutout remains intact alongside the medal
    expect(screen.getByTestId("legacy-gold-kid-hub-v2-cutout")).toBeTruthy();
  });
});
