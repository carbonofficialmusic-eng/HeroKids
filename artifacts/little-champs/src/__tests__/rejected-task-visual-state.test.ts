import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const src = readFileSync(resolve(__dirname, "../pages/kid-dashboard.tsx"), "utf8");
const css = readFileSync(resolve(__dirname, "../index.css"), "utf8");

describe("rejected task visual state", () => {
  it("marks rejected cards explicitly in full, compact and shopping-list layouts", () => {
    expect(src.match(/showAsRejected \? "rejected"/g)?.length).toBe(3);
    expect(src).not.toContain("rgba(59,130,246,0.2)");
    expect(src).not.toContain("rgba(59,130,246,0.15)");
  });
  it("gives rejected cards an opaque surface and a retry affordance", () => {
    expect(css).toMatch(/\[data-task-visual-state="rejected"\] \{[^}]*background: linear-gradient\(145deg, #4a1d1a/);
    expect(css).toContain(".lc-rejected-retry");
  });
  it("keeps rejection local to the current member and respects availability", () => {
    expect(src).toContain('const isRejected = completionStatus === "rejected"');
    expect(src).toContain("const showAsRejected = isRejected && !showAsApproved && !allMembersCompleted");
    expect(src).toContain("showAsRejected && isActionable");
    expect(src).toContain("!dueDateInfo.expired && !isWeekendUnavailable");
  });
});
