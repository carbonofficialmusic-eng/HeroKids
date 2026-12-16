// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";

const mockUseFeatureFlags = vi.fn();
const mockUseFokus = vi.fn();

vi.mock("@/hooks/useMinigamesFeature", () => ({
  useFeatureFlags: () => mockUseFeatureFlags(),
}));

vi.mock("@/hooks/use-fokus", () => ({
  useFokus: () => mockUseFokus(),
}));

import { AdaptiveGlassProvider } from "@/hooks/use-adaptive-glass";

const css = readFileSync(path.resolve(__dirname, "../styles/adaptive-glass.css"), "utf8");

describe("Adaptive Glass Design System isolation", () => {
  beforeEach(() => {
    document.documentElement.classList.remove("lc-glass", "lc-fokus");
    mockUseFeatureFlags.mockReset();
    mockUseFokus.mockReset();
  });

  it("does not add lc-glass when feature flag is off", () => {
    mockUseFeatureFlags.mockReturnValue({ data: { adaptive_glass_enabled: false } });
    mockUseFokus.mockReturnValue({ active: false });
    render(<AdaptiveGlassProvider><div /></AdaptiveGlassProvider>);
    expect(document.documentElement.classList.contains("lc-glass")).toBe(false);
  });

  it("adds lc-glass when feature flag is on and Fokus is off", () => {
    mockUseFeatureFlags.mockReturnValue({ data: { adaptive_glass_enabled: true } });
    mockUseFokus.mockReturnValue({ active: false });
    render(<AdaptiveGlassProvider><div /></AdaptiveGlassProvider>);
    expect(document.documentElement.classList.contains("lc-glass")).toBe(true);
  });

  it("never activates lc-glass while Fokus Mode is active", () => {
    mockUseFeatureFlags.mockReturnValue({ data: { adaptive_glass_enabled: true } });
    mockUseFokus.mockReturnValue({ active: true });
    render(<AdaptiveGlassProvider><div /></AdaptiveGlassProvider>);
    expect(document.documentElement.classList.contains("lc-glass")).toBe(false);
  });

  it("scopes every CSS rule to html.lc-glass and excludes .lc-fokus", () => {
    const stripped = css
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/@media[^{]+\{/g, "");
    const ruleHeaders = [...stripped.matchAll(/(?:^|[}])\s*([^{}]+)\{/g)]
      .map((m) => m[1].trim())
      .filter(Boolean);
    expect(ruleHeaders.length).toBeGreaterThan(20);
    for (const header of ruleHeaders) {
      expect(header).toContain("html.lc-glass");
      expect(header).toContain(":not(.lc-fokus)");
    }
  });
});
