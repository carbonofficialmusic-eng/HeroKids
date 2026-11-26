// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { queryClient } from "../lib/queryClient";
import { ThemeProvider } from "../components/theme-provider";
import { FokusProvider, useFokus, memberInitials } from "../hooks/use-fokus";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { FokusSettingsCard } from "../components/fokus/fokus-settings-card";

const platform = vi.hoisted(() => ({ native: false, name: "web" }));
vi.mock("@/lib/platform", () => ({ isNativePlatform: () => platform.native }));
vi.mock("@capacitor/core", () => ({ Capacitor: { getPlatform: () => platform.name } }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "u1" }, isLoading: false, isAuthenticated: true }) }));

type Fam = { familyName: string; subscriptionTier: string; fokusEnabled?: boolean };
function stubApi(family: Fam, memberFamily = family.familyName, role = "parent") {
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === "PATCH") {
      family.fokusEnabled = JSON.parse(String(init.body)).fokusEnabled;
    }
    const body = String(url).includes("/api/families/current")
      ? family
      : { id: "m1", role, familyName: memberFamily, displayName: "Anna Berg" };
    return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
  }));
}

function Probe() {
  const { active, ios, role, ready } = useFokus();
  return (
    <div>
      <span data-testid="state">{active ? "on" : "off"}</span>
      <span data-testid="ios-state">{ios ? "ios" : "other"}</span>
      <span data-testid="role-state">{role}</span>
      <span data-testid="ready-state">{ready ? "ready" : "loading"}</span>
      <Avatar><AvatarImage src="/skin.png" alt="" data-testid="avatar-img" /><AvatarFallback>AB</AvatarFallback></Avatar>
    </div>
  );
}
const renderApp = (extra?: ReactNode) => render(
  <QueryClientProvider client={queryClient}>
    <ThemeProvider><FokusProvider><Probe />{extra}</FokusProvider></ThemeProvider>
  </QueryClientProvider>,
);

beforeEach(() => {
  platform.native = false;
  platform.name = "web";
  localStorage.clear();
  localStorage.setItem("theme", "dark");
  document.documentElement.className = "";
});
afterEach(() => { cleanup(); queryClient.clear(); vi.unstubAllGlobals(); });

describe("Fokus effective mode", () => {
  it("is off by default when the flag is missing", async () => {
    stubApi({ familyName: "F", subscriptionTier: "family_hero" });
    renderApp();
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId("state").textContent).toBe("off");
  });

  it("is off when explicitly disabled", async () => {
    stubApi({ familyName: "F", subscriptionTier: "family_hero", fokusEnabled: false });
    renderApp();
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId("state").textContent).toBe("off");
  });

  it.each(["free", "family", "family_plus"])("requires exact Family Pro (%s stays off)", async (tier) => {
    stubApi({ familyName: "F", subscriptionTier: tier, fokusEnabled: true });
    renderApp();
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId("state").textContent).toBe("off");
  });

  it("never activates on native Android", async () => {
    platform.native = true;
    platform.name = "android";
    stubApi({ familyName: "F", subscriptionTier: "family_hero", fokusEnabled: true });
    renderApp();
    await new Promise((r) => setTimeout(r, 30));
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByTestId("state").textContent).toBe("off");
  });

  it.each(["parent", "child"])("activates the complete iOS boundary for %s profiles", async (role) => {
    platform.native = true;
    platform.name = "ios";
    stubApi({ familyName: "F", subscriptionTier: "family_hero", fokusEnabled: true }, "F", role);
    const view = renderApp();
    expect(screen.getByTestId("ready-state").textContent).toBe("loading");
    await waitFor(() => expect(screen.getByTestId("state").textContent).toBe("on"));
    expect(screen.getByTestId("ios-state").textContent).toBe("ios");
    expect(screen.getByTestId("role-state").textContent).toBe(role);
    expect(document.documentElement.classList.contains("lc-fokus-ios")).toBe(true);
    await waitFor(() => expect(document.documentElement.classList.contains("light")).toBe(true));
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(screen.queryByTestId("avatar-img")).toBeNull();
    expect(vi.mocked(fetch).mock.calls.every(([, init]) => !init?.method || init.method === "GET")).toBe(true);
    view.unmount();
    expect(document.documentElement.classList.contains("lc-fokus-ios")).toBe(false);
  });

  it.each([undefined, false])("keeps iOS off when the flag is %s", async (fokusEnabled) => {
    platform.native = true;
    platform.name = "ios";
    stubApi({ familyName: "F", subscriptionTier: "family_hero", fokusEnabled });
    renderApp();
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId("state").textContent).toBe("off");
    expect(document.documentElement.classList.contains("lc-fokus-ios")).toBe(false);
  });

  it.each(["free", "family", "family_plus"])("does not grant iOS Fokus to %s", async (subscriptionTier) => {
    platform.native = true;
    platform.name = "ios";
    stubApi({ familyName: "F", subscriptionTier, fokusEnabled: true });
    renderApp();
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId("state").textContent).toBe("off");
  });

  it("allows an iOS parent to enable Fokus, without writing game data", async () => {
    platform.native = true;
    platform.name = "ios";
    stubApi({ familyName: "F", subscriptionTier: "family_hero", fokusEnabled: false });
    renderApp(<FokusSettingsCard enabled={false} subscriptionTier="family_hero" canManage />);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByTestId("switch-fokus"));
    await waitFor(() => expect(screen.getByTestId("state").textContent).toBe("on"));
    const writes = vi.mocked(fetch).mock.calls.filter(([, init]) => init?.method === "PATCH");
    expect(writes).toHaveLength(1);
    expect(String(writes[0][0])).toContain("/api/families/settings");
    expect(JSON.parse(String(writes[0][1]?.body))).toEqual({ fokusEnabled: true });
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("restores the stored theme on iOS when Fokus is switched off", async () => {
    platform.native = true;
    platform.name = "ios";
    stubApi({ familyName: "F", subscriptionTier: "family_hero", fokusEnabled: true });
    renderApp();
    await waitFor(() => expect(screen.getByTestId("state").textContent).toBe("on"));
    queryClient.setQueryData(["/api/families/current"], { familyName: "F", subscriptionTier: "family_hero", fokusEnabled: false });
    await waitFor(() => expect(screen.getByTestId("state").textContent).toBe("off"));
    await waitFor(() => expect(document.documentElement.classList.contains("dark")).toBe(true));
    expect(document.documentElement.classList.contains("lc-fokus-ios")).toBe(false);
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("does not expose the settings switch on Android", async () => {
    platform.native = true;
    platform.name = "android";
    stubApi({ familyName: "F", subscriptionTier: "family_hero", fokusEnabled: true });
    renderApp(<FokusSettingsCard enabled subscriptionTier="family_hero" canManage />);
    expect(screen.queryByTestId("switch-fokus")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ["family_hero", false],
    ["free", true],
  ] as const)("disables iOS switch for %s with canManage=%s", async (subscriptionTier, canManage) => {
    platform.native = true;
    platform.name = "ios";
    stubApi({ familyName: "F", subscriptionTier, fokusEnabled: false });
    renderApp(<FokusSettingsCard enabled={false} subscriptionTier={subscriptionTier} canManage={canManage} />);
    expect(screen.getByTestId("switch-fokus").hasAttribute("disabled")).toBe(true);
    fireEvent.click(screen.getByTestId("switch-fokus"));
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(vi.mocked(fetch).mock.calls.some(([, init]) => init?.method === "PATCH")).toBe(false);
  });

  it("ignores a family that does not belong to the current member", async () => {
    stubApi({ familyName: "Other", subscriptionTier: "family_hero", fokusEnabled: true }, "Mine");
    renderApp();
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId("state").textContent).toBe("off");
  });

  it("activates for Family Pro, forces scoped light, keeps stored theme and shows initials", async () => {
    stubApi({ familyName: "F", subscriptionTier: "family_hero", fokusEnabled: true });
    const view = renderApp();
    await waitFor(() => expect(screen.getByTestId("state").textContent).toBe("on"));
    const root = document.documentElement;
    expect(root.classList.contains("lc-fokus")).toBe(true);
    expect(root.classList.contains("light")).toBe(true);
    expect(root.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(screen.queryByTestId("avatar-img")).toBeNull();
    expect(screen.getByText("AB")).toBeTruthy();
    view.unmount();
    expect(root.classList.contains("lc-fokus")).toBe(false);
  });
});

describe("memberInitials", () => {
  it("builds calm initials", () => {
    expect(memberInitials("Anna Berg")).toBe("AB");
    expect(memberInitials("leon")).toBe("LE");
    expect(memberInitials("")).toBe("?");
  });
});
