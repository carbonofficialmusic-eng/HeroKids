// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { getJoinableRewards } from "@/lib/joinable-rewards";
import { JoinableRewardsGrid, JoinableRewardsIcon } from "@/components/joinable-rewards-grid";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

afterEach(cleanup);
const rewards = (count: number) => Array.from({ length: count }, (_, i) => ({
  id: `reward-${i}`, memberId: "other", participants: [] as { memberId: string }[],
}));

it.each([0, 1, 3, 4, 5, 8])("automatically switches at four cards, without truncating %i rewards", count => {
  const items = rewards(count);
  render(<JoinableRewardsGrid count={items.length}>
    {items.map(item => <button key={item.id}>{item.id}</button>)}
  </JoinableRewardsGrid>);
  const grid = screen.getByTestId("joinable-rewards-grid");
  expect(grid.dataset.compact).toBe(String(count >= 4));
  expect(grid.className.includes("lc-joinable-rewards-grid--compact")).toBe(count >= 4);
  expect(screen.queryAllByRole("button")).toHaveLength(count);
  expect(screen.queryByRole("link")).toBeNull();
});

it("counts only joinable rewards, ignoring own, joined and dismissed entries", () => {
  const items = rewards(6);
  items[0].memberId = "me";
  items[1].participants = [{ memberId: "me" }];
  const visible = getJoinableRewards(items, "me", new Set(["reward-2"]));
  expect(visible.map(item => item.id)).toEqual(["reward-3", "reward-4", "reward-5"]);
  expect(getJoinableRewards(items, undefined)).toEqual([]);
  expect(items).toHaveLength(6);
});

it("returns to the normal layout after joining or dismissing a fourth card", () => {
  const items = rewards(4);
  const { rerender } = render(<JoinableRewardsGrid count={4}>{null}</JoinableRewardsGrid>);
  expect(screen.getByTestId("joinable-rewards-grid").dataset.compact).toBe("true");
  items[0].participants.push({ memberId: "me" });
  const visible = getJoinableRewards(items, "me");
  rerender(<JoinableRewardsGrid count={visible.length}>{null}</JoinableRewardsGrid>);
  expect(screen.getByTestId("joinable-rewards-grid").dataset.compact).toBe("false");
});

it("uses a compact illustration and matching reserved space", () => {
  const { container } = render(<JoinableRewardsIcon />);
  const image = container.querySelector("img")!;
  expect(image.getAttribute("src")).toBe("/nav-icons/join-rewards.png");
  expect(container.firstElementChild?.className).toContain("h-16 w-16");
  expect(image.className).toContain("w-14 h-14");
  const dir = path.dirname(fileURLToPath(import.meta.url));
  expect(existsSync(path.resolve(dir, "../../public/nav-icons/join-rewards.png"))).toBe(true);
  const page = readFileSync(path.resolve(dir, "../pages/kid-dashboard.tsx"), "utf8");
  expect(page).toContain('<JoinableRewardsGrid count={joinableRewards.length} compact={kidDashboardView === "grid"}>');
  expect(page).toContain("<JoinableRewardsIcon />");
});
