// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { isVersionOlder, parseSemver } from "../lib/ios-version-check";
import { IosUpdateGate } from "../components/ios-update-gate";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (_key: string, defaultValue?: string) => defaultValue ?? _key,
  }),
}));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

function renderGate(
  flags: { min_ios_version: string; ios_update_required: boolean },
  opts: { forceNativeForTest?: boolean; installedVersionForTest?: string | null },
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  queryClient.setQueryData(["/api/feature-flags"], flags);
  return render(
    <QueryClientProvider client={queryClient}>
      <IosUpdateGate {...opts} />
    </QueryClientProvider>,
  );
}

describe("ios-version-check & IosUpdateGate", () => {
  it("parses semver safely and compares versions numerically (fail-open on invalid input)", () => {
    expect(parseSemver("1.3")).toEqual([1, 3, 0]);
    expect(parseSemver("1.10.2")).toEqual([1, 10, 2]);
    expect(parseSemver("")).toBeNull();
    expect(parseSemver("abc")).toBeNull();

    expect(isVersionOlder("1.3", "1.4")).toBe(true);
    expect(isVersionOlder("1.3.9", "1.4")).toBe(true);
    expect(isVersionOlder("1.4", "1.4.0")).toBe(false);
    expect(isVersionOlder("1.10", "1.4")).toBe(false);
    expect(isVersionOlder("1.5", "1.4")).toBe(false);

    // Fail-open when empty or malformed
    expect(isVersionOlder("1.3", "")).toBe(false);
    expect(isVersionOlder(null, "1.4")).toBe(false);
    expect(isVersionOlder("invalid", "1.4")).toBe(false);
  });

  it("never renders on web or when min_ios_version is empty or satisfied", () => {
    renderGate(
      { min_ios_version: "1.4", ios_update_required: true },
      { forceNativeForTest: false, installedVersionForTest: "1.3" },
    );
    expect(screen.queryByTestId("ios-update-gate")).toBeNull();

    cleanup();
    renderGate(
      { min_ios_version: "", ios_update_required: true },
      { forceNativeForTest: true, installedVersionForTest: "1.3" },
    );
    expect(screen.queryByTestId("ios-update-gate")).toBeNull();

    cleanup();
    renderGate(
      { min_ios_version: "1.4", ios_update_required: true },
      { forceNativeForTest: true, installedVersionForTest: "1.4" },
    );
    expect(screen.queryByTestId("ios-update-gate")).toBeNull();
  });

  it("renders a dismissible soft notice when ios_update_required is false", () => {
    renderGate(
      { min_ios_version: "1.4", ios_update_required: false },
      { forceNativeForTest: true, installedVersionForTest: "1.3" },
    );
    expect(screen.getByTestId("ios-update-gate")).toBeTruthy();
    expect(screen.getByTestId("ios-update-version-meta").textContent).toBe("v1.3 → v1.4");
    const laterBtn = screen.getByTestId("button-ios-update-later");
    fireEvent.click(laterBtn);
    expect(screen.queryByTestId("ios-update-gate")).toBeNull();
  });

  it("renders a non-dismissible required update screen when ios_update_required is true", () => {
    renderGate(
      { min_ios_version: "1.4", ios_update_required: true },
      { forceNativeForTest: true, installedVersionForTest: "1.3" },
    );
    expect(screen.getByTestId("ios-update-gate")).toBeTruthy();
    expect(screen.getByTestId("button-ios-update-store")).toBeTruthy();
    expect(screen.queryByTestId("button-ios-update-later")).toBeNull();
  });
});
