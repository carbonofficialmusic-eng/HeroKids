// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import i18n from "@/i18n";
import { KidBonusRewards, type KidBonusReward } from "@/components/kid-bonus-rewards";

const rewards: KidBonusReward[] = [
  { id: "a", slug: "test-a", bonusPoints: 100, rewardType: "points", customReward: null },
  { id: "b", slug: "test-b", bonusPoints: 0, rewardType: "custom", customReward: "Familienausflug" },
  { id: "c", slug: "test-c", bonusPoints: 40, rewardType: "points", customReward: null },
];
beforeEach(async () => { await i18n.changeLanguage("de"); });
afterEach(() => { cleanup(); sessionStorage.clear(); });

it("shows a fixed two-card list with points and custom rewards, unchanged across grid toggles", () => {
  const { rerender, container } = render(<div data-view="list"><KidBonusRewards achievements={rewards} /></div>);
  const before = screen.getByTestId("kid-bonus-list").innerHTML;
  expect(screen.getByTestId("kid-bonus-list").className).toBe("space-y-3");
  expect(container.querySelectorAll(".lc-kid-achievement-card")).toHaveLength(2);
  expect(screen.getByText("+100 Punkte")).toBeTruthy();
  expect(screen.getByText("Familienausflug")).toBeTruthy();
  rerender(<div data-view="grid"><KidBonusRewards achievements={rewards} /></div>);
  expect(screen.getByTestId("kid-bonus-list").innerHTML).toBe(before);
  expect(container.querySelector(".lc-kid-reward-compact-grid")).toBeNull();
});

it("preserves the overview link and returns to the correct mobile or desktop section", () => {
  const { rerender } = render(<KidBonusRewards achievements={rewards} />);
  const mobile = screen.getByTestId("button-view-all-achievements");
  expect(mobile.getAttribute("href")).toBe("/my-achievements");
  fireEvent.click(mobile);
  expect(sessionStorage.getItem("dashboardScrollTarget")).toBe("section-bonus-rewards");
  rerender(<KidBonusRewards achievements={rewards} sidebar />);
  fireEvent.click(screen.getByTestId("button-view-all-achievements-desktop"));
  expect(sessionStorage.getItem("dashboardScrollTarget")).toBe("section-bonus-rewards-desktop");
});

it("keeps the information popover working", async () => {
  render(<KidBonusRewards achievements={rewards.slice(0, 1)} />);
  fireEvent.click(screen.getByTestId("button-info-test-a"));
  expect(await screen.findByText("achievements.desc_test-a")).toBeTruthy();
  expect(screen.queryByTestId("button-view-all-achievements")).toBeNull();
});

it("does not render an empty bonus section", () => {
  const { container } = render(<KidBonusRewards achievements={[]} />);
  expect(container.innerHTML).toBe("");
});

it("places bonuses directly after the pinboard in both responsive branches, inside the onboarding gates", () => {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const source = readFileSync(path.resolve(dir, "../pages/kid-dashboard.tsx"), "utf8");
  expect(source).toMatch(/<Pinboard currentMemberId=\{member\?\.id \?\? null\} \/>\s*<\/div>\s*\{fv\("community"\) && <KidBonusRewards achievements=\{specialRewards\} \/>\}/);
  expect(source).toMatch(/data-testid="kid-start-sidebar-content"[\s\S]*?<Pinboard currentMemberId=\{member\?\.id \?\? null\} \/>\s*<KidBonusRewards achievements=\{specialRewards\} sidebar \/>/);
  expect(source.match(/<KidBonusRewards/g)).toHaveLength(2);
  expect(source).not.toContain('section="bonus"');
});
