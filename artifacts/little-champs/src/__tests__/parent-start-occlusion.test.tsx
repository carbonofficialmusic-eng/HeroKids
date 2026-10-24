// @vitest-environment jsdom
import { cleanup, renderHook, act } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { updateParentStartOcclusion, useParentStartOcclusion } from "@/hooks/useParentStartOcclusion";

afterEach(() => { cleanup(); document.body.innerHTML = ""; vi.restoreAllMocks(); });

function box(element: HTMLElement, top: number, height: number) {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue({ top, bottom: top + height, height } as DOMRect);
}

it("hides only the overlap, preserving visible content below the artwork and its fade", () => {
  const artwork = document.createElement("div");
  const overlapping = document.createElement("div");
  const below = document.createElement("div");
  box(artwork, 100, 400);
  box(overlapping, 300, 800);
  box(below, 600, 800);
  updateParentStartOcclusion(artwork, [overlapping, below]);
  expect(overlapping.style.getPropertyValue("--lc-start-cover-start")).toBe("112px");
  expect(overlapping.style.getPropertyValue("--lc-start-cover-end")).toBe("200px");
  expect(below.style.getPropertyValue("--lc-start-cover-end")).toBe("-100px");
  box(overlapping, 150, 800);
  updateParentStartOcclusion(artwork, [overlapping]);
  expect(overlapping.style.getPropertyValue("--lc-start-cover-end")).toBe("350px");
});

it.each(["parent", "child"] as const)("tracks %s nested scrolling, leaves active controls alone, and cleans up when setup ends", (surface) => {
  const frames: FrameRequestCallback[] = [];
  vi.spyOn(window, "requestAnimationFrame").mockImplementation(callback => { frames.push(callback); return frames.length; });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  const artClass = surface === "child" ? "lc-kh-hero__art" : "lc-start__artwork";
  const rootClass = surface === "child" ? "lc-kid-start" : "lc-dashboard-start";
  document.body.innerHTML = `<div class="${artClass}"></div><div class="${rootClass}"><div class="lc-start"></div><fieldset class="lc-start-actions--locked"></fieldset><div class="lc-start-content--locked"></div></div><header></header>`;
  const artwork = document.querySelector<HTMLElement>(`.${artClass}`)!;
  const section = document.querySelector<HTMLElement>(".lc-start-content--locked")!;
  box(artwork, 100, 400);
  box(section, 600, 800);
  const { rerender } = renderHook(({ enabled }) => useParentStartOcclusion(enabled, surface), { initialProps: { enabled: true } });
  act(() => { frames.shift()!(0); });
  expect(section.style.getPropertyValue("--lc-start-cover-end")).toBe("-100px");
  box(section, 200, 800);
  act(() => { section.dispatchEvent(new Event("scroll")); frames.shift()!(0); });
  expect(section.style.getPropertyValue("--lc-start-cover-end")).toBe("300px");
  expect(document.querySelector(".lc-start")!.getAttribute("style")).toBeNull();
  expect(document.querySelector("header")!.getAttribute("style")).toBeNull();
  rerender({ enabled: false });
  expect(section.style.getPropertyValue("--lc-start-cover-end")).toBe("");
  expect(document.querySelector("fieldset")!.style.getPropertyValue("--lc-start-cover-end")).toBe("");
});
