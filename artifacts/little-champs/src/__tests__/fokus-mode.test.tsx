// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { queryClient } from "../lib/queryClient";
import { ThemeProvider } from "../components/theme-provider";
import { FokusProvider, useFokus, memberInitials } from "../hooks/use-fokus";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";

const platform = vi.hoisted(() => ({ native: false }));
vi.mock("@/lib/platform", () => ({ isNativePlatform: () => platform.native }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "u1" }, isLoading: false, isAuthenticated: true }) }));

type Fam = { familyName: string; subscriptionTier: string; fokusEnabled?: boolean };
function stubApi(family: Fam, memberFamily = family.familyName) {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const body = String(url).includes("/api/families/current")
      ? family
      : { id: "m1", role: "parent", familyName: memberFamily, displayName: "Anna Berg" };
    return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
  }));
}

function Probe() {
  const { active } = useFokus();
  return (
    <div>
      <span data-testid="state">{active ? "on" : "off"}</span>
      <Avatar><AvatarImage src="/skin.png" alt="" data-testid="avatar-img" /><AvatarFallback>AB</AvatarFallback></Avatar>
    </div>
  );
}
const renderApp = () => render(
  <QueryClientProvider client={queryClient}>
    <ThemeProvider><FokusProvider><Probe /></FokusProvider></ThemeProvider>
  </QueryClientProvider>,
);

beforeEach(() => {
  platform.native = false;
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

  it("never activates on native platforms", async () => {
    platform.native = true;
    stubApi({ familyName: "F", subscriptionTier: "family_hero", fokusEnabled: true });
    renderApp();
    await new Promise((r) => setTimeout(r, 30));
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByTestId("state").textContent).toBe("off");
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
