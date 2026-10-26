// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
vi.mock("@/lib/platform", () => ({ isNativePlatform: () => true }));
import i18n from "@/i18n";
import { BackgroundLayerContext } from "@/components/background-layer";
import { ParentStartBackdrop } from "@/components/parent-start-screen";
import { ChildStarterBackdrop } from "@/components/child-starter-heroes";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

beforeEach(async () => { await i18n.changeLanguage("de"); });
afterEach(async () => { cleanup(); document.body.innerHTML = ""; await i18n.changeLanguage("en"); });

it("bounds the native child backdrop to its artwork and fades the solid layer into the inert board", () => {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const css = readFileSync(path.resolve(dir, "../components/child-starter-heroes.css"), "utf8");
  const backdrop = css.match(/\.lc-kh-hero\s*\{([^}]+)\}/)?.[1];
  expect(backdrop).toContain("height: calc(var(--kh-w) * 558 / 1024)");
  expect(backdrop).not.toMatch(/bottom\s*:\s*0/);
  expect(backdrop).toContain("-webkit-mask-image: linear-gradient(to bottom, #000 78%, transparent)");
  expect(backdrop).toContain("mask-image: linear-gradient(to bottom, #000 78%, transparent)");
  expect(css).toMatch(/@media \(max-width: 640px\)\s*\{\s*\.lc-kh-hero\s*\{\s*height: calc\(100vw \* 558 \/ 640\)/);
});

it("paints the welcome artwork in the existing skin background, outside clipped page content", () => {
  const background = document.createElement("div");
  background.style.position = "fixed";
  background.dataset.backgroundLayer = "";
  document.body.appendChild(background);
  const { container, rerender } = render(
    <BackgroundLayerContext.Provider value={background}>
      <div className="lc-dashboard overflow-x-clip"><ParentStartBackdrop /></div>
    </BackgroundLayerContext.Provider>,
  );
  const image = screen.getByTestId("img-parent-start-background");
  expect(background.contains(image)).toBe(true);
  expect(container.contains(image)).toBe(false);
  expect(image.style.backgroundImage).toContain("/images/welcome-start.webp");
  expect(image.tagName).toBe("DIV");
  rerender(<BackgroundLayerContext.Provider value={background}><div /></BackgroundLayerContext.Provider>);
  expect(background.childElementCount).toBe(0);
});

it("attaches the image after the shared background ref becomes available", () => {
  const { rerender } = render(
    <BackgroundLayerContext.Provider value={null}><ParentStartBackdrop /></BackgroundLayerContext.Provider>,
  );
  expect(screen.queryByTestId("img-parent-start-background")).toBeNull();
  const background = document.createElement("div");
  document.body.appendChild(background);
  rerender(
    <BackgroundLayerContext.Provider value={background}><ParentStartBackdrop /></BackgroundLayerContext.Provider>,
  );
  expect(background.contains(screen.getByTestId("img-parent-start-background"))).toBe(true);
});

it("updates the existing backdrop immediately when the app language changes", async () => {
  const background = document.createElement("div");
  document.body.appendChild(background);
  render(
    <BackgroundLayerContext.Provider value={background}>
      <ParentStartBackdrop /><ChildStarterBackdrop />
    </BackgroundLayerContext.Provider>,
  );
  expect(screen.getByTestId("img-parent-start-background").style.backgroundImage).toContain("welcome-start.webp");
  expect(screen.getByTestId("img-starter-banner").getAttribute("src")).toContain("welcome-kid-start.webp");
  for (const language of ["en", "es", "fr", "ja", "ko", "pt", "sv", "zh"]) {
    await act(async () => { await i18n.changeLanguage(language); });
    expect(screen.getByTestId("img-parent-start-background").style.backgroundImage)
      .toContain(`welcome-start-${language}.webp`);
    expect(screen.getByTestId("img-starter-banner").getAttribute("src"))
      .toContain(`welcome-kid-start-${language}.webp`);
  }
});
