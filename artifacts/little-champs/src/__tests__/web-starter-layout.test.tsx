// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ParentStartScreen, ParentStartBackdrop } from "../components/parent-start-screen";
import { ChildStarterHeroes, ChildStarterBackdrop } from "../components/child-starter-heroes";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const platform = vi.hoisted(() => ({ native: false }));
vi.mock("@/lib/platform", () => ({ isNativePlatform: () => platform.native }));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    i18n: { language: "de", resolvedLanguage: "de" },
    t: (key: string, options?: string | { defaultValue?: string }) =>
      typeof options === "string" ? options : options?.defaultValue || key,
  }),
}));
const options = [{ id: "t-rex", name: "T-Rex" }, { id: "princess-tiara", name: "Prinzessin" }, { id: "junior-champion", name: "Junior Champ" }];
const parentProps = { options, taskCreated: false, selecting: false, error: null, onChoose: vi.fn(), onCreateTask: vi.fn() };

afterEach(() => {
  cleanup();
  document.getElementById("root")?.remove();
  platform.native = false;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("renders both browser artworks in flow before their real controls, without fixed overlays", () => {
  const parent = render(<><ParentStartBackdrop /><ParentStartScreen {...parentProps} /></>);
  const parentArt = screen.getByTestId("web-starter-artwork-parent");
  expect(parentArt.nextElementSibling?.className).toBe("lc-start__body");
  expect(parentArt.closest(".lc-web-starter")).toBeTruthy();
  expect(screen.queryByTestId("img-parent-start-background")).toBeNull();
  expect(screen.queryByTestId("fixed-starter-surface")).toBeNull();
  fireEvent.click(screen.getByTestId("button-first-task"));
  expect(parentProps.onCreateTask).toHaveBeenCalledOnce();
  parent.unmount();

  render(<><ChildStarterBackdrop /><ChildStarterHeroes {...parentProps} starsFound={0} /></>);
  const childArt = screen.getByTestId("web-starter-artwork-child");
  expect(childArt.nextElementSibling?.className).toBe("lc-kh-box");
  expect(childArt.closest(".lc-web-starter")).toBeTruthy();
  expect(screen.queryByTestId("img-starter-banner")).toBeNull();
  expect(screen.getAllByTestId(/^link-starter-/)).toHaveLength(3);
});

it("shows a working scroll hint only while the selection is below the viewport", async () => {
  const root = document.createElement("div");
  root.id = "root";
  root.scrollTo = vi.fn();
  document.body.append(root);
  let controlsTop = 1000;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const top = this.className === "lc-start__body" ? controlsTop : 0;
    return { top, bottom: top + 100, left: 0, right: 400, width: 400, height: 100, x: 0, y: top, toJSON() {} };
  });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => window.setTimeout(() => callback(0), 0));
  render(<ParentStartScreen {...parentProps} />, { container: root });
  fireEvent.click(screen.getByTestId("button-starter-scroll-down"));
  expect(root.scrollTo).toHaveBeenCalledWith({ top: 916, behavior: "smooth" });
  controlsTop = 100;
  await act(async () => { root.dispatchEvent(new Event("scroll")); await new Promise(resolve => setTimeout(resolve, 10)); });
  expect(screen.queryByTestId("button-starter-scroll-down")).toBeNull();
});

it("keeps native onboarding fixed in portrait and makes it scrollable in landscape", () => {
  platform.native = true;
  let isLandscape = false;
  const listeners = new Set<() => void>();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(orientation: landscape)" ? isLandscape : false,
    media: query,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));

  const root = document.createElement("div");
  root.id = "root";
  document.body.append(root);

  const view = render(<><ChildStarterBackdrop /><ChildStarterHeroes {...parentProps} starsFound={0} /></>, { container: root });
  expect(screen.queryByTestId("web-starter-artwork-child")).toBeNull();
  expect(document.querySelector(".lc-web-starter")).toBeNull();
  expect(screen.getByTestId("fixed-starter-surface")).toBeTruthy();

  isLandscape = true;
  act(() => {
    listeners.forEach(listener => listener());
    window.dispatchEvent(new Event("resize"));
  });
  expect(screen.getByTestId("web-starter-artwork-child")).toBeTruthy();
  expect(document.querySelector(".lc-web-starter")).toBeTruthy();
  expect(screen.queryByTestId("fixed-starter-surface")).toBeNull();

  isLandscape = false;
  act(() => {
    listeners.forEach(listener => listener());
    window.dispatchEvent(new Event("resize"));
  });
  expect(screen.queryByTestId("web-starter-artwork-child")).toBeNull();
  expect(document.querySelector(".lc-web-starter")).toBeNull();
  expect(screen.getByTestId("fixed-starter-surface")).toBeTruthy();
  view.unmount();
});

it("uses shared web geometry and hides only the inactive normal board sections", () => {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const css = readFileSync(path.resolve(dir, "../components/web-starter-artwork.css"), "utf8");
  expect(css).toContain("height: calc(100vw * 400 / 1024)");
  expect(css).toContain("height: calc(100vw * 400 / 640)");
  expect(css).toContain(".lc-web-onboarding .lc-start-content--locked");
  expect(css).toContain(".lc-web-onboarding .lc-start-actions--locked");
  expect(css).not.toContain("overflow-y: hidden");
});

it("overrides the later container and max-w-7xl utilities for full-width browser artwork", () => {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const css = readFileSync(path.resolve(dir, "../components/web-starter-artwork.css"), "utf8");
  // Two classes outrank the single-class Tailwind utility rules even when
  // Vite emits the utility stylesheet after component styles.
  expect(css).toMatch(/\.lc-web-onboarding\s+\.lc-web-start-container\s*\{[^}]*width:\s*100%;[^}]*max-width:\s*none;/);
  // Only the controls are capped; the artwork itself remains viewport-wide.
  expect(css).toMatch(/\.lc-web-start-artwork\s*\{[^}]*width:\s*100vw;/);
  expect(css).toMatch(/\.lc-web-starter\s+\.lc-kh-links\s*\{[^}]*max-width:\s*720px;/);
});

it("pulses the web hint without losing centering and respects reduced motion", () => {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const css = readFileSync(path.resolve(dir, "../components/web-starter-artwork.css"), "utf8");
  expect(css).toContain("animation: lc-web-start-pulse 1.8s ease-in-out infinite");
  expect(css).toContain("transform: translateX(-50%) scale(1.045)");
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.lc-web-start-scroll-hint,\s*\.lc-web-start-scroll-hint svg\s*\{\s*animation: none/);
});
