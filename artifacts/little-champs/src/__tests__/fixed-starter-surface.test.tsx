// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { FixedStarterSurface } from "../components/fixed-starter-surface";
vi.mock("@/lib/platform", () => ({ isNativePlatform: () => true }));

afterEach(() => {
  cleanup();
  document.getElementById("root")?.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("pins starter controls while leaving the board scroll container unchanged", () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  const root = document.createElement("div");
  root.id = "root";
  root.style.overflowY = "auto";
  root.scrollTop = 80;
  document.body.append(root);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    top: 20, left: 16, width: 360, height: 480,
    bottom: 500, right: 376, x: 16, y: 20, toJSON() {},
  });
  const choose = vi.fn();
  const view = render(
    <FixedStarterSurface surfaceClassName="lc-dashboard-start">
      <button onClick={choose}>Choose</button>
      <nav>All three counters</nav>
    </FixedStarterSurface>,
    { container: root },
  );
  const surface = screen.getByTestId("fixed-starter-surface");
  expect(surface.parentElement).toBe(root);
  expect(surface.style.top).toBe("100px");
  expect(surface.style.width).toBe("360px");
  expect(surface.className).toContain("lc-dashboard-start");
  expect(screen.getByTestId("fixed-starter-placeholder").style.height).toBe("480px");
  act(() => { root.scrollTop = 240; root.dispatchEvent(new Event("scroll")); });
  expect(surface.style.top).toBe("100px");
  expect(root.style.overflowY).toBe("auto");
  act(() => screen.getByText("Choose").click());
  expect(choose).toHaveBeenCalledOnce();
  view.unmount();
  expect(root.querySelector(".lc-fixed-starter")).toBeNull();
  expect(root.style.overflowY).toBe("auto");
});
