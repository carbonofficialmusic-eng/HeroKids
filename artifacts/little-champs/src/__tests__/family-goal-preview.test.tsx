// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { familyGoalPreview } from "@/lib/family-goal-preview";
import { FamilyGoalsViewAll } from "@/components/family-goals-view-all";
import i18n from "@/i18n";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

beforeEach(async () => { await i18n.changeLanguage("de"); });
afterEach(() => { cleanup(); sessionStorage.clear(); });

function Preview({ goals, view = "list" }: { goals: { id: string; isActive: boolean }[]; view?: "list" | "grid" }) {
  const preview = familyGoalPreview(goals, view);
  return <section>
    {preview.visible.map(goal => <span key={goal.id} data-testid="preview-goal">{goal.id}</span>)}
    <FamilyGoalsViewAll hasMore={preview.hasMore} />
  </section>;
}
const goals = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `goal-${i}`, isActive: true }));

it.each([0, 1, 3, 4, 8])("shows at most three active goals and the right link threshold for %i goals", count => {
  const data = goals(count);
  data.splice(1, 0, { id: "completed", isActive: false });
  const original = data.slice();
  render(<Preview goals={data} />);
  expect(screen.queryAllByTestId("preview-goal").map(el => el.textContent))
    .toEqual(goals(Math.min(count, 3)).map(goal => goal.id));
  expect(!!screen.queryByTestId("button-view-all-family-goals")).toBe(count > 3);
  expect(data).toEqual(original);
});

it("updates immediately when goals are created, completed or removed", () => {
  const three = goals(3);
  const { rerender } = render(<Preview goals={three} />);
  expect(screen.queryByRole("link")).toBeNull();
  const four = goals(4);
  rerender(<Preview goals={four} />);
  expect(screen.getByRole("link").getAttribute("href")).toBe("/family-goals");
  rerender(<Preview goals={four.map((g, i) => ({ ...g, isActive: i !== 0 }))} />);
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.getAllByTestId("preview-goal").map(el => el.textContent)).toEqual(["goal-1", "goal-2", "goal-3"]);
  rerender(<Preview goals={four} />);
  rerender(<Preview goals={three} />);
  expect(screen.queryByRole("link")).toBeNull();
});

it("uses the existing overview and remembers the originating dashboard section", () => {
  render(<Preview goals={goals(4)} />);
  const link = screen.getByRole("link", { name: "Alle ansehen →" });
  fireEvent.click(link);
  expect(sessionStorage.getItem("dashboardScrollTarget")).toBe("section-family-goals");
});

it("uses the same preview and link policy on both actual dashboards", () => {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  for (const file of ["dashboard", "kid-dashboard"]) {
    const source = readFileSync(path.resolve(dir, `../pages/${file}.tsx`), "utf8");
    expect(source).toContain('from "@/lib/family-goal-preview"');
    expect(source).toContain('<FamilyGoalsViewAll hasMore={');
    expect(source).toContain('id="section-family-goals"');
    expect(source).toMatch(/(?:parentGoalPreview|goalPreview)\.visible\.map/);
    expect(source).not.toMatch(/(?:parentGoals|goals)\.filter\(g => g\.isActive\)\.map/);
  }
});

it("uses compact family-goal cards only when each dashboard's grid mode is selected", () => {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const parent = readFileSync(path.resolve(dir, "../pages/dashboard.tsx"), "utf8");
  const child = readFileSync(path.resolve(dir, "../pages/kid-dashboard.tsx"), "utf8");
  expect(parent).toContain('dashboardView === "grid" ? "lc-goals-compact-grid" : "space-y-3"');
  expect(child).toContain('kidDashboardView === "grid" ? "lc-goals-compact-grid" : "space-y-6"');
  expect(parent).toContain("familyGoalPreview(parentGoals, dashboardView)");
  expect(child).toContain("familyGoalPreview(goals, kidDashboardView)");
  const css = readFileSync(path.resolve(dir, "../components/dashboard-family-goals.css"), "utf8");
  expect(css).toContain("grid-template-columns: repeat(2, minmax(0, 1fr))");
  expect(css).toContain("min-height: 44px");
  // Every selector is tied to the opt-in grid; list and full-page cards are untouched.
  const selectors = css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{/g);
  for (const [, selector] of selectors) expect(selector.trim()).toMatch(/^\.lc-goals-compact-grid/);
});

it.each([0, 3, 4, 5, 8])("shows four cards in grid mode and a link only when more exist (%i active)", count => {
  const data = [...goals(count), { id: "inactive", isActive: false }];
  render(<Preview goals={data} view="grid" />);
  expect(screen.queryAllByTestId("preview-goal").map(el => el.textContent))
    .toEqual(goals(Math.min(count, 4)).map(goal => goal.id));
  expect(!!screen.queryByTestId("button-view-all-family-goals")).toBe(count > 4);
});

it("switches the limit and link threshold immediately with the selected layout", () => {
  const data = goals(4);
  const { rerender } = render(<Preview goals={data} view="list" />);
  expect(screen.getAllByTestId("preview-goal")).toHaveLength(3);
  expect(screen.getByRole("link")).toBeTruthy();
  rerender(<Preview goals={data} view="grid" />);
  expect(screen.getAllByTestId("preview-goal")).toHaveLength(4);
  expect(screen.queryByRole("link")).toBeNull();
  rerender(<Preview goals={goals(5)} view="grid" />);
  expect(screen.getAllByTestId("preview-goal")).toHaveLength(4);
  expect(screen.getByRole("link")).toBeTruthy();
  rerender(<Preview goals={data} view="list" />);
  expect(screen.getAllByTestId("preview-goal")).toHaveLength(3);
});
