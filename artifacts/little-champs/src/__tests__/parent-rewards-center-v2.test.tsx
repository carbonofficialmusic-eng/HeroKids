// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ParentRewardsCenterV2 } from "../components/parent-rewards-center-v2";

const mockRedemptions = [
  {
    id: "red-1",
    rewardId: "rew-1",
    memberId: "kid-juri",
    pointsSpent: 300,
    originalPointsSpent: 300,
    status: "approved",
    sharingStatus: "not_shared" as const,
    redeemedAt: "2026-12-21T10:00:00.000Z",
    reward: {
      id: "rew-1",
      title: "Filmabend mit Snacks",
      description: "Freie Filmauswahl mit Popcorn",
      pointThreshold: 300,
    },
    member: {
      id: "kid-juri",
      displayName: "Juri",
      avatarUrl: null,
      activeSkinId: "princess-tiara",
      color: "#a855f7",
    },
  },
  {
    id: "red-done-1",
    rewardId: "rew-2",
    memberId: "kid-juri",
    pointsSpent: 150,
    originalPointsSpent: 150,
    status: "completed",
    sharingStatus: "not_shared" as const,
    redeemedAt: "2026-12-10T10:00:00.000Z",
    reward: {
      id: "rew-2",
      title: "Eis essen gehen",
      description: null,
      pointThreshold: 150,
    },
    member: {
      id: "kid-juri",
      displayName: "Juri",
      avatarUrl: null,
      activeSkinId: "princess-tiara",
      color: "#a855f7",
    },
  },
];

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    i18n: { language: "de" },
    t: (key: string, opts?: string | { count?: number; defaultValue?: string }) => {
      if (typeof opts === "string") return opts;
      return opts?.defaultValue ?? key;
    },
  }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

afterEach(() => {
  cleanup();
});

function renderCenter(overrides: Partial<React.ComponentProps<typeof ParentRewardsCenterV2>> = {}) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  qc.setQueryData(["/api/reward-redemptions"], mockRedemptions);

  const defaultProps: React.ComponentProps<typeof ParentRewardsCenterV2> = {
    member: {
      id: "parent-riewert",
      displayName: "Riewert",
      color: "#0ea5e9",
      role: "parent",
      totalPoints: 83,
      totalEarned: 260,
    } as any,
    isRealParent: true,
    familyMembers: [],
    subscriptionTier: "family_pro",
    trialEndsAt: null,
    activeRewards: [
      {
        id: "rew-1",
        title: "Filmabend mit Snacks",
        description: "Popcorn inklusive",
        pointThreshold: 300,
        isActive: true,
        iconEmoji: "🍿",
      } as any,
      {
        id: "rew-3",
        title: "Kaffee-Pause",
        description: null,
        pointThreshold: 50,
        isActive: true,
        iconEmoji: "☕",
      } as any,
    ],
    rewardRequests: [],
    onBack: vi.fn(),
    onCreateReward: vi.fn(),
    onEditReward: vi.fn(),
    onDeleteReward: vi.fn(),
    isDeletingReward: false,
    onRedeemReward: vi.fn(),
    isRedeemingReward: false,
    ...overrides,
  };

  return {
    ...render(
      <QueryClientProvider client={qc}>
        <ParentRewardsCenterV2 {...defaultProps} />
      </QueryClientProvider>,
    ),
    props: defaultProps,
  };
}

describe("ParentRewardsCenterV2 unified rewards center", () => {
  it("defaults to Shop on the left, with the Verwalten counter and collapsed Erfüllt section", () => {
    renderCenter();

    const manageTab = screen.getByTestId("tab-parent-rewards-v2-manage");
    const shopTab = screen.getByTestId("tab-parent-rewards-v2-shop");
    expect(manageTab.getAttribute("aria-selected")).toBe("false");
    expect(shopTab.getAttribute("aria-selected")).toBe("true");
    expect(shopTab.compareDocumentPosition(manageTab) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByTestId("badge-parent-rewards-v2-manage-count").textContent).toBe("1");

    fireEvent.click(manageTab);
    // Active redemption card is shown
    expect(screen.getByTestId("card-v2-redemption-red-1")).toBeTruthy();

    // Erfüllt section is collapsed by default and expands on click
    const toggle = screen.getByTestId("button-parent-rewards-v2-fulfilled-toggle");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.textContent).toContain("Erfüllt (1)");
    expect(screen.queryByTestId("list-parent-rewards-v2-fulfilled")).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByTestId("card-v2-fulfilled-red-done-1")).toBeTruthy();
  });

  it("switches to Shop with points bar, edit/delete buttons, ready/locked states, and keeps + Belohnung in both tabs", () => {
    const onCreateReward = vi.fn();
    const onEditReward = vi.fn();
    const onDeleteReward = vi.fn();
    const onRedeemReward = vi.fn();

    renderCenter({ onCreateReward, onEditReward, onDeleteReward, onRedeemReward });

    // + Belohnung works in Manage tab
    fireEvent.click(screen.getByTestId("tab-parent-rewards-v2-manage"));
    fireEvent.click(screen.getByTestId("button-parent-rewards-v2-add"));
    expect(onCreateReward).toHaveBeenCalledTimes(1);

    // Switch to Shop tab
    fireEvent.click(screen.getByTestId("tab-parent-rewards-v2-shop"));
    expect(screen.getByTestId("parent-rewards-v2-points-bar").textContent).toContain("83");

    // + Belohnung also works in Shop tab and keeps Shop tab active
    fireEvent.click(screen.getByTestId("button-parent-rewards-v2-add"));
    expect(onCreateReward).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("tab-parent-rewards-v2-shop").getAttribute("aria-selected")).toBe("true");

    // Locked vs Ready states
    expect(screen.getByTestId("card-v2-shop-reward-rew-1").getAttribute("data-reward-visual-state")).toBe("locked");
    expect(screen.getByTestId("card-v2-shop-reward-rew-3").getAttribute("data-reward-visual-state")).toBe("ready");

    // Parent edit, delete, and redeem actions
    fireEvent.click(screen.getByTestId("button-v2-edit-reward-rew-1"));
    expect(onEditReward).toHaveBeenCalledWith(expect.objectContaining({ id: "rew-1" }));

    fireEvent.click(screen.getByTestId("button-v2-delete-reward-rew-1"));
    expect(onDeleteReward).toHaveBeenCalledWith("rew-1");

    fireEvent.click(screen.getByTestId("button-v2-redeem-rew-3"));
    expect(onRedeemReward).toHaveBeenCalledWith("rew-3");
  });

  it("renders the top-right grid/list toggle and switches both Verwalten and Shop to 2-column grid", () => {
    const onChangeDashboardView = vi.fn();
    const { rerender, props } = renderCenter({
      dashboardView: "list",
      onChangeDashboardView,
    });

    const toggle = screen.getByTestId("button-kid-view-toggle");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(screen.getByTestId("tab-parent-rewards-v2-manage"));
    expect(screen.getByTestId("list-parent-rewards-v2-manage").getAttribute("data-layout")).toBe("list");

    fireEvent.click(toggle);
    expect(onChangeDashboardView).toHaveBeenCalledWith("grid");

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    qc.setQueryData(["/api/reward-redemptions"], mockRedemptions);
    rerender(
      <QueryClientProvider client={qc}>
        <ParentRewardsCenterV2 {...props} dashboardView="grid" onChangeDashboardView={onChangeDashboardView} />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId("button-kid-view-toggle").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("list-parent-rewards-v2-manage").getAttribute("data-layout")).toBe("grid");

    fireEvent.click(screen.getByTestId("tab-parent-rewards-v2-shop"));
    expect(screen.getByTestId("list-parent-rewards-v2-shop").getAttribute("data-layout")).toBe("grid");
  });
});
