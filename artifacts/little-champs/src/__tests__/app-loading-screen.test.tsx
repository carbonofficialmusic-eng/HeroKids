// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { APP_LOADING_RECOVERY_MS, AppLoadingScreen } from "@/components/app-loading-screen";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("matches the bootstrap logo size, pulse and black background without a spinner", () => {
  render(<AppLoadingScreen />);
  const loader = screen.getByTestId("app-loading-screen");
  const logo = screen.getByAltText("Little Champs");
  expect(loader.style.background).toBe("rgb(0, 0, 0)");
  expect(logo.className).toBe("lc-bootstrap-logo");
  expect(logo.getAttribute("width")).toBe("96");
  expect(logo.getAttribute("height")).toBe("96");
  expect(logo.getAttribute("src")).toContain("/images/little-champs-logo.webp");
  expect(loader.textContent).toBe("");
  expect(loader.querySelector(".animate-spin")).toBeNull();
});

it("reveals a reload recovery button if loading stalls beyond the recovery threshold", () => {
  vi.useFakeTimers();
  render(<AppLoadingScreen />);
  expect(screen.queryByTestId("app-loading-retry-button")).toBeNull();

  act(() => {
    vi.advanceTimersByTime(APP_LOADING_RECOVERY_MS);
  });

  expect(screen.getByTestId("app-loading-stalled-message")).toBeTruthy();
  expect(screen.getByTestId("app-loading-retry-button")).toBeTruthy();
});

it("keeps NativeLoginScreen eagerly bundled so iOS login never suspends on AppLoadingScreen", () => {
  const source = readFileSync(path.resolve(__dirname, "../App.tsx"), "utf8");
  expect(source).toContain('import NativeLoginScreen from "@/pages/native-login";');
  expect(source).not.toContain('lazy(() => import("@/pages/native-login"))');
});

it("uses the same loading screen across authentication, redirects and both dashboards", () => {
  for (const file of [
    "../App.tsx", "../components/ProtectedRoute.tsx",
    "../pages/auto-redirect.tsx", "../pages/dashboard.tsx", "../pages/kid-dashboard.tsx",
  ]) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    expect(source).toContain("return <AppLoadingScreen />;");
  }
});
