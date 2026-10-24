import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const css = readFileSync(path.resolve(dir, "../pages/skins-gallery-mobile.css"), "utf8");
const page = readFileSync(path.resolve(dir, "../pages/skins-gallery.tsx"), "utf8");

it("only compacts phone portrait layout without changing the existing theme colors", () => {
  expect(css).toContain("@media (max-width: 640px) and (orientation: portrait)");
  expect(css).not.toMatch(/(?:^|[;{])\s*(?:color|background|border-color)\s*:/);
  expect(page).toContain('import "./skins-gallery-mobile.css"');
});

it("caps the preview and keeps actions readable in two columns above the collectible grid", () => {
  expect(css).toMatch(/\.lc-preview-art\s*\{[^}]*width:\s*176px;[^}]*width:\s*min\(176px,\s*23svh\)/);
  expect(css).toMatch(/\.lc-preview-art\s*\{[^}]*aspect-ratio:\s*1/);
  expect(css).toMatch(/\.lc-preview-actions\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  expect(css).toContain("min-height: 44px");
  expect(css).toContain("white-space: normal");
  expect(css).toMatch(/button:only-child\s*\{\s*grid-column:\s*1\s*\/\s*-1/);
  expect(page).toContain('data-testid="button-toggle-background"');
  expect(page).toContain('className="lc-skin-collection flex-1"');
});

it("compacts all three counters without removing point or star information", () => {
  for (const name of ["lc-points-chip", "lc-stars-chip", "lc-cards-chip"]) {
    expect(css).toContain(name);
    expect(page).toContain(name);
  }
  expect(page).toContain("{starStats.starsFound}/{starStats.totalStars}");
  expect(page).toContain("{availableCards} {t('skins.cardsAvailable')}");
});
