// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ParentStartContentGate } from "@/components/parent-start-content-gate";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

afterEach(cleanup);

it("dims and blocks buttons and links until the skin transition is finished", () => {
  const action = vi.fn();
  const navigate = vi.fn();
  const content = <>
    <button onClick={action}>Create note</button>
    <a href="/rewards" onClick={navigate}>Rewards</a>
  </>;
  const { rerender } = render(<ParentStartContentGate locked data-testid="gate">{content}</ParentStartContentGate>);
  const gate = screen.getByTestId("gate");
  expect(gate.hasAttribute("inert")).toBe(true);
  expect(gate.getAttribute("aria-disabled")).toBe("true");
  expect(gate.className).toContain("lc-start-content--locked");
  expect(gate.hasAttribute("hidden")).toBe(false);
  expect(gate.style.display).not.toBe("none");
  fireEvent.click(screen.getByText("Create note"));
  expect(fireEvent.click(screen.getByText("Rewards"))).toBe(false);
  expect(action).not.toHaveBeenCalled();
  expect(navigate).not.toHaveBeenCalled();
  rerender(<ParentStartContentGate locked={false} data-testid="gate">{content}</ParentStartContentGate>);
  expect(gate.hasAttribute("inert")).toBe(false);
  expect(gate.hasAttribute("aria-disabled")).toBe(false);
  expect(gate.className).not.toContain("lc-start-content--locked");
  fireEvent.click(screen.getByText("Create note"));
  expect(action).toHaveBeenCalledOnce();
});

it("covers both dashboard columns without locking the welcome cards or task dialog", () => {
  const dashboard = readFileSync(path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), "../pages/dashboard.tsx",
  ), "utf8");
  expect(dashboard.match(/<ParentStartContentGate locked=\{start.visible\}/g)).toHaveLength(2);
  const main = dashboard.indexOf('<ParentStartContentGate locked={start.visible}');
  const sidebar = dashboard.lastIndexOf('<ParentStartContentGate locked={start.visible}');
  expect(main).toBeGreaterThan(dashboard.indexOf('data-testid="dashboard-action-buttons"'));
  expect(main).toBeGreaterThan(dashboard.indexOf("<ParentStartScreen"));
  expect(dashboard.indexOf("<Pinboard", sidebar)).toBeLessThan(dashboard.lastIndexOf("</ParentStartContentGate>"));
  expect(dashboard.indexOf("<Leaderboard", sidebar)).toBeLessThan(dashboard.lastIndexOf("</ParentStartContentGate>"));
  expect(dashboard.indexOf("<TaskDialog")).toBeGreaterThan(dashboard.lastIndexOf("</ParentStartContentGate>"));
});

it("locks the child board from bonus rewards to the bottom in both layouts, leaving hero choice active", () => {
  const dashboard = readFileSync(path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), "../pages/kid-dashboard.tsx",
  ), "utf8");
  const mainStart = dashboard.indexOf('<ParentStartContentGate locked={showKidStarter}');
  const mainEnd = dashboard.indexOf("</ParentStartContentGate>", mainStart);
  const main = dashboard.slice(mainStart, mainEnd);
  expect(dashboard.match(/<ParentStartContentGate locked=\{showKidStarter\}/g)).toHaveLength(2);
  expect(dashboard).toContain('useParentStartOcclusion(showKidStarter && isNativePlatform(), "child")');
  expect(mainStart).toBeGreaterThan(dashboard.indexOf("<ChildStarterHeroes"));
  expect(main).toContain('id="section-bonus-rewards"');
  expect(main).toContain('id="pinboard"');
  expect(main).toContain("<Leaderboard");
  expect(mainEnd).toBeLessThan(dashboard.indexOf("{/* end left column */}"));
  const sidebar = dashboard.slice(dashboard.lastIndexOf('<ParentStartContentGate locked={showKidStarter}'), dashboard.lastIndexOf("</ParentStartContentGate>"));
  expect(sidebar).toContain("<Pinboard");
  expect(sidebar).toContain("<Leaderboard");
  expect(dashboard.indexOf("<ChildStarterCelebration")).toBeGreaterThan(dashboard.lastIndexOf("</ParentStartContentGate>"));
});
