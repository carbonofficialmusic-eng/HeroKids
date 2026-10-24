// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { OnboardingTour } from "@/components/onboarding-tour";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
afterEach(() => { cleanup(); document.body.innerHTML = ""; vi.restoreAllMocks(); });

it("tracks family goals during long nested smooth scrolling and resize without a trailing animation", () => {
  const frames: FrameRequestCallback[] = [];
  vi.spyOn(window, "requestAnimationFrame").mockImplementation(callback => { frames.push(callback); return frames.length; });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  const root = document.createElement("div");
  root.id = "root";
  root.scrollTo = vi.fn();
  const target = document.createElement("button");
  target.dataset.tour = "tour-family-goals";
  root.appendChild(target);
  document.body.appendChild(root);
  let top = 300;
  let width = 200;
  vi.spyOn(target, "getBoundingClientRect").mockImplementation(() => ({
    top, left: 100, width, height: 60, right: 100 + width, bottom: top + 60,
  } as DOMRect));
  render(<QueryClientProvider client={new QueryClient()}><OnboardingTour onClose={vi.fn()} /></QueryClientProvider>);
  for (let step = 0; step < 9; step++) fireEvent.click(screen.getByText("tour.next"));
  const spotlight = screen.getByTestId("tour-spotlight");
  expect(spotlight.style.top).toBe("290px");
  expect(spotlight.style.width).toBe("220px");
  for (const nextTop of [250, 170, 200]) {
    top = nextTop;
    act(() => { root.dispatchEvent(new Event("scroll")); frames.shift()!(0); });
    expect(spotlight.style.top).toBe(`${top - 10}px`);
  }
  width = 300;
  act(() => { window.dispatchEvent(new Event("resize")); frames.shift()!(0); });
  expect(spotlight.style.width).toBe("320px");
  expect(spotlight.style.transition).toBe("");
  fireEvent.click(screen.getByText("tour.next"));
  expect(screen.queryByTestId("tour-spotlight")).toBeNull();
});
