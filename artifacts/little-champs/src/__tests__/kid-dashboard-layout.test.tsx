// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { KidDashboardViewToggle, KidRewardGrid } from "@/components/kid-dashboard-layout";
import { JoinableRewardsGrid } from "@/components/joinable-rewards-grid";

afterEach(cleanup);

function Board() {
  const [view, setView] = useState<"list" | "grid">("list");
  return <>
    <KidDashboardViewToggle view={view} onChange={setView} gridLabel="Raster" listLabel="Liste" />
    {["rewards", "treasure"].map(section =>
      <KidRewardGrid key={section} section={section} compact={view === "grid"} listClassName="original-list">
        <button disabled>Locked</button><button>Action</button>
      </KidRewardGrid>
    )}
    <JoinableRewardsGrid count={5} compact={view === "grid"}>
      {Array.from({ length: 5 }, (_, i) => <div key={i}>Invite {i}</div>)}
    </JoinableRewardsGrid>
  </>;
}

it("one switch changes the shop, treasure and joinable sections and restores their list layouts", () => {
  render(<Board />);
  const toggle = screen.getByTestId("button-kid-view-toggle");
  for (const mode of ["list", "grid", "list"]) {
    if (mode === "grid" || toggle.getAttribute("aria-pressed") === "true") fireEvent.click(toggle);
    const compact = mode === "grid";
    expect(toggle.getAttribute("aria-pressed")).toBe(String(compact));
    expect(toggle.textContent).toBe("");
    expect(toggle.getAttribute("aria-label")).toBe(compact ? "Liste" : "Raster");
    for (const section of ["rewards", "treasure"]) {
      const grid = screen.getByTestId(`kid-${section}-layout`);
      expect(grid.dataset.compact).toBe(String(compact));
      expect(grid.className).toBe(compact ? "lc-kid-reward-compact-grid" : "original-list");
    }
    expect(screen.getByTestId("joinable-rewards-grid").dataset.compact).toBe(String(compact));
    expect(screen.getAllByText(/^Invite /)).toHaveLength(5);
    expect(screen.getAllByRole("button", { name: "Locked" }).every(button => (button as HTMLButtonElement).disabled)).toBe(true);
  }
});

it("grid can be selected even with fewer than four invitations", () => {
  render(<JoinableRewardsGrid count={1} compact><button>Join</button></JoinableRewardsGrid>);
  expect(screen.getByTestId("joinable-rewards-grid").dataset.compact).toBe("true");
  expect(screen.getByRole("button", { name: "Join" })).toBeTruthy();
});

it("the real board places its classic switch beside the star counter and keeps Kid Hub board sections compact", () => {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const source = readFileSync(path.resolve(dir, "../pages/kid-dashboard.tsx"), "utf8");
  expect(source.match(/<KidDashboardViewToggle/g)).toHaveLength(2);
  const toolbar = source.slice(source.indexOf('data-testid="kid-dashboard-layout-toolbar"'), source.indexOf('className="lc-kid-points-card'));
  expect(toolbar).toContain('data-testid="link-stars-to-skins"');
  expect(toolbar).toContain('data-testid="button-scroll-to-pinboard-kid"');
  expect(toolbar).toContain('<div className="ml-auto flex-shrink-0">');
  expect(toolbar).toContain("<KidDashboardViewToggle");
  expect(source).toContain('compact={kidDashboardView === "grid"} section="rewards"');
  expect(source).toContain('compact={kidHubActive || kidDashboardView === "grid"} section="treasure"');
  expect(source).toContain("useMemberDashboardView(member?.id)");
  expect(source).toContain('<JoinableRewardsGrid count={joinableRewards.length} compact={kidHubActive || kidDashboardView === "grid"}>');
  expect(source).toContain('const goalPreview = familyGoalPreview(goals, kidDashboardView)');
});
