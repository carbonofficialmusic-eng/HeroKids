import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

const app = readFileSync(resolve(__dirname, "../App.tsx"), "utf8");
const css = readFileSync(resolve(__dirname, "../index.css"), "utf8");

it("covers every analytics state with the settings background", () => {
  expect(app).toMatch(/<Route path="\/analytics">\s*<div className="lc-settings-background min-h-screen">\s*<Analytics \/>\s*<\/div>\s*<\/Route>/);
  expect(css).toContain(".lc-settings-page,\n.lc-settings-background {");
  expect(css).toContain("html:not(.dark) .lc-settings-background,");
});

it("does not make the analytics background transparent for equipped skins", () => {
  const transparencyRule = css.match(/html:not\(\.dark\) \[data-skin-background="visible"\] :is\(([\s\S]*?)\) \{/);
  expect(transparencyRule).not.toBeNull();
  expect(transparencyRule![1]).not.toContain(".lc-settings-background");
});
