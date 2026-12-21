// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { useDuoUnfolded } from "../hooks/useDuoUnfolded";
import { KidHubBackBar } from "../components/kid-hub-home";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, opts?: string | { defaultValue?: string }) =>
      typeof opts === "string" ? opts : opts?.defaultValue ?? key,
  }),
}));

function Probe() {
  const unfolded = useDuoUnfolded();
  return <div data-testid="duo-unfolded">{String(unfolded)}</div>;
}

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.lcDevice;
  window.matchMedia = originalMatchMedia;
});

describe("Unfolded iPhone Duo V2 Split View", () => {
  it("returns false on non-Duo devices even when viewport >= 600x600", () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    render(<Probe />);
    expect(screen.getByTestId("duo-unfolded").textContent).toBe("false");
  });

  it("returns true ONLY when data-lc-device=iphone-duo AND viewport matches >= 600x600", () => {
    let listener: ((e: MediaQueryListEvent) => void) | null = null;
    let matches = false;
    window.matchMedia = vi.fn().mockImplementation(() => ({
      get matches() {
        return matches;
      },
      addEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => {
        listener = cb;
      },
      removeEventListener: vi.fn(),
    }));

    document.documentElement.dataset.lcDevice = "iphone-duo";
    render(<Probe />);
    expect(screen.getByTestId("duo-unfolded").textContent).toBe("false");

    act(() => {
      matches = true;
      listener?.({ matches: true } as MediaQueryListEvent);
    });
    expect(screen.getByTestId("duo-unfolded").textContent).toBe("true");
  });

  it("hides the redundant Back button in Split View while keeping rightSlot visible", () => {
    const { rerender } = render(
      <KidHubBackBar
        onBack={vi.fn()}
        hideBackButton={true}
        rightSlot={<div data-testid="right-toggle">Toggle</div>}
      />,
    );
    expect(screen.queryByTestId("button-kid-hub-back")).toBeNull();
    expect(screen.getByTestId("right-toggle")).toBeTruthy();

    rerender(<KidHubBackBar onBack={vi.fn()} hideBackButton={true} />);
    expect(screen.queryByTestId("kid-hub-subview-header")).toBeNull();
  });
});
