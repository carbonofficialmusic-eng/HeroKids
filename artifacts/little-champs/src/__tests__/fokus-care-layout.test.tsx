import { readFileSync } from "node:fs";
import { URL } from "node:url";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../components/fokus/fokus.css", import.meta.url), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "");
const mobile = css.slice(css.indexOf("@media (max-width: 1023px)"), css.indexOf("@media (max-width: 767px)"));

describe("mobile Fokus care layout", () => {
  it("allows the grid track to shrink below the navigation's intrinsic width", () => {
    expect(mobile).toMatch(/\.fk-shell\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    expect(mobile).toMatch(/\.fk-shell\s*\{[^}]*grid-template-rows:\s*auto 1fr/);
  });

  it("keeps the grid children inside the available width", () => {
    for (const selector of ["fk-sidebar", "fk-main"]) {
      expect(css).toMatch(new RegExp(`\\.${selector}\\s*\\{[^}]*min-width:\\s*0`));
    }
  });

  it("hides the old horizontal menu and reserves space for the bottom navigation", () => {
    expect(mobile).toMatch(/\.fk-sidebar-nav\s*\{[^}]*display:\s*none/);
    expect(mobile).not.toMatch(/overflow-x:\s*auto/);
    expect(mobile).toMatch(/\.fk-main\s*\{[^}]*padding-bottom:\s*calc\(5\.5rem \+ env\(safe-area-inset-bottom\)\)/);
  });
});
