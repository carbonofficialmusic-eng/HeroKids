// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({
  openAddReward: vi.fn(),
  openSendPoints: vi.fn(),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("../components/fokus/fokus-care-frame", () => ({
  useFokusCare: () => ({ ...actions, member: { id: "parent", familyName: "Testfamilie", totalPoints: 100 } }),
}));
vi.mock("@/components/reward-dialog", () => ({ RewardDialog: () => null }));
vi.mock("@/pages/rewards-board", () => ({ default: () => <div data-testid="embedded-rewards-board" /> }));

import { FokusCareRewardsContent } from "../components/fokus/fokus-care-sections";

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("Fokus parent reward actions", () => {
  it("places creation and sending points together beneath the rewards heading", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
    client.setQueryData(["/api/rewards"], []);
    render(<QueryClientProvider client={client}><FokusCareRewardsContent /></QueryClientProvider>);
    const group = screen.getByTestId("fokus-care-reward-actions");
    expect(group.previousElementSibling?.querySelector("h2")?.textContent).toBe("fokus.m.navRewards");
    const create = within(group).getByRole("button", { name: "fokus.addReward" });
    expect(create.classList.contains("fk-btn-primary")).toBe(true);
    const send = within(group).getByRole("button", { name: "fokus.sendPoints" });
    expect(within(group).getAllByRole("button")).toHaveLength(2);
    fireEvent.click(create);
    fireEvent.click(send);
    expect(actions.openAddReward).toHaveBeenCalledTimes(1);
    expect(actions.openSendPoints).toHaveBeenCalledTimes(1);
    await screen.findByTestId("embedded-rewards-board");
    client.clear();
  });
});
