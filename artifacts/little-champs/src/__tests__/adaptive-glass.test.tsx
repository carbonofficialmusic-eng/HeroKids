// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";

const mockUseFokus = vi.fn();

vi.mock("@/hooks/use-fokus", () => ({
  useFokus: () => mockUseFokus(),
}));

import { AdaptiveGlassProvider } from "@/hooks/use-adaptive-glass";

const css = readFileSync(path.resolve(__dirname, "../styles/adaptive-glass.css"), "utf8");

describe("Adaptive Glass Design System isolation", () => {
  beforeEach(() => {
    document.documentElement.classList.remove("lc-glass", "lc-fokus");
    mockUseFokus.mockReset();
  });

  it("permanently adds lc-glass when Fokus is off", () => {
    mockUseFokus.mockReturnValue({ active: false });
    render(<AdaptiveGlassProvider><div /></AdaptiveGlassProvider>);
    expect(document.documentElement.classList.contains("lc-glass")).toBe(true);
  });

  it("never activates lc-glass while Fokus Mode is active", () => {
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
