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

  it("scrolls only the menu without expanding the header vertically", () => {
    expect(mobile).toMatch(/\.fk-sidebar-nav\s*\{[^}]*min-width:\s*0/);
    expect(mobile).toMatch(/\.fk-sidebar-nav\s*\{[^}]*flex:\s*none/);
    expect(mobile).toMatch(/\.fk-sidebar-nav\s*\{[^}]*overflow-x:\s*auto/);
  });
});
