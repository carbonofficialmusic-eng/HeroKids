// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { afterEach, describe, expect, it, vi } from "vitest";

const fokus = vi.hoisted(() => ({ state: { active: false, ready: true, role: null as "parent" | "child" | null, eligible: false } }));
vi.mock("@/hooks/use-fokus", () => ({ useFokus: () => fokus.state, memberInitials: (n: string) => n.slice(0, 2).toUpperCase() }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (k: string) => k }) }));
vi.mock("@/components/app-loading-screen", () => ({ AppLoadingScreen: () => <div data-testid="loading" /> }));

import { FokusCollectionGuard } from "../components/fokus/fokus-route-guard";
import { FokusMemberNav, FokusMemberTabs, parseFokusMemberView, fokusMemberHref } from "../components/fokus/fokus-member-nav";
import i18n from "i18next";
import { FOKUS_KEYS, FOKUS_OVERRIDES, applyFokusTerms, restoreFokusTerms } from "../components/fokus/fokus-terms";

afterEach(() => cleanup());
const set = (s: Partial<typeof fokus.state>) => { fokus.state = { active: false, ready: true, role: null, eligible: false, ...s }; };

function renderAt(path: string, ui: React.ReactNode) {
  const mem = memoryLocation({ path, record: true });
  render(<Router hook={mem.hook} searchHook={mem.searchHook}>{ui}</Router>);
  return mem;
}

describe("collection route guard", () => {
  it("renders the gallery in standard mode", () => {
    set({});
    renderAt("/skins", <FokusCollectionGuard><div data-testid="gallery" /></FokusCollectionGuard>);
    expect(screen.getByTestId("gallery")).toBeTruthy();
  });
  it("never flashes the gallery while Fokus state is unresolved", () => {
    set({ ready: false });
    renderAt("/skins", <FokusCollectionGuard><div data-testid="gallery" /></FokusCollectionGuard>);
    expect(screen.queryByTestId("gallery")).toBeNull();
  });
  it("redirects a member to the member overview on direct /skins access", () => {
    set({ active: true, role: "child" });
    const mem = renderAt("/skins", <FokusCollectionGuard><div data-testid="gallery" /></FokusCollectionGuard>);
    expect(screen.queryByTestId("gallery")).toBeNull();
    expect(mem.history?.at(-1)).toBe("/kid-dashboard");
  });
  it("redirects care staff to the care overview", () => {
    set({ active: true, role: "parent" });
    const mem = renderAt("/skins-gallery", <FokusCollectionGuard><div data-testid="gallery" /></FokusCollectionGuard>);
    expect(mem.history?.at(-1)).toBe("/dashboard");
  });
});

describe("member chrome", () => {
  it("shows the four-item member hierarchy outside the board, without collection links", () => {
    set({ active: true, role: "child" });
    renderAt("/my-rewards", <FokusMemberNav />);
    const nav = screen.getByTestId("nav-fokus-member");
    const hrefs = Array.from(nav.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/kid-dashboard", "/tasks", "/kid-dashboard?view=rewards", "/kid-dashboard?view=community"]);
    expect(hrefs.some((h) => h?.includes("skins"))).toBe(false);
    expect(nav.querySelector("img")).toBeNull();
    expect(screen.getByTestId("link-fokus-member-rewards").getAttribute("aria-current")).toBe("page");
  });
  it("does not double the navigation on the member board (shell renders its own)", () => {
    set({ active: true, role: "child" });
    renderAt("/kid-dashboard", <FokusMemberNav />);
    expect(screen.queryByTestId("nav-fokus-member")).toBeNull();
  });
  it("derives the board view from the URL, falling back to the day view", () => {
    expect(parseFokusMemberView("?view=tasks")).toBe("tasks");
    expect(parseFokusMemberView("view=community")).toBe("community");
    expect(parseFokusMemberView("?view=skins")).toBe("day");
    expect(parseFokusMemberView("")).toBe("day");
    expect(fokusMemberHref("day")).toBe("/kid-dashboard");
    set({ active: true, role: "child" });
    renderAt("/kid-dashboard?view=rewards", <FokusMemberTabs layout="sidebar" />);
    expect(screen.getByTestId("link-fokus-member-rewards").getAttribute("aria-current")).toBe("page");
    expect(screen.getByTestId("link-fokus-member-day").getAttribute("aria-current")).toBeNull();
  });
  it("is absent in standard mode and for care staff", () => {
    set({});
    renderAt("/kid-dashboard", <FokusMemberNav />);
    expect(screen.queryByTestId("nav-fokus-member")).toBeNull();
    cleanup();
    set({ active: true, role: "parent" });
    renderAt("/dashboard", <FokusMemberNav />);
    expect(screen.queryByTestId("nav-fokus-member")).toBeNull();
  });
});

describe("terminology overlay (curated keys)", () => {
  const locales = ["de", "en", "fr", "es", "pt", "sv", "ja", "zh", "ko"];

  it("defines every curated key for all 9 locales and never alters brand/tier names", () => {
    for (const l of locales) {
      for (const k of FOKUS_KEYS) expect(FOKUS_OVERRIDES[l][k]).toBeTruthy();
      expect(JSON.stringify(FOKUS_OVERRIDES[l])).not.toMatch(/Family Pro|Little Champs/);
    }
  });

  it("overrides only curated keys and restores exact originals (incl. interpolation, Family Pro)", async () => {
    await i18n.init({
      lng: "de", resources: {
        de: { translation: {
          familyGoals: { title: "Familienziele" },
          settings: { parent: "Elternteil", child: "Kind" },
          fokus: { badge: "Family Pro" },
          dashboard: { familyGoals: "Familienziele", greet: "Hallo {{name}}, deine Familie" },
        } },
      },
    });
    applyFokusTerms();
    expect(i18n.t("familyGoals.title")).toBe("Gruppenziele");
    expect(i18n.t("settings.parent")).toBe("Betreuung");
    expect(i18n.t("settings.child")).toBe("Mitglied");
    // Arbitrary sentences and brand names are untouched.
    expect(i18n.t("dashboard.greet", { name: "Mia" })).toBe("Hallo Mia, deine Familie");
    expect(i18n.t("fokus.badge")).toBe("Family Pro");
    // Missing keys are never invented.
    expect(i18n.exists("chat.allMembers")).toBe(false);
    restoreFokusTerms();
    expect(i18n.t("familyGoals.title")).toBe("Familienziele");
    expect(i18n.t("settings.parent")).toBe("Elternteil");
    expect(i18n.t("dashboard.greet", { name: "Mia" })).toBe("Hallo Mia, deine Familie");
  });
});

describe("leaderboard in Fokus", () => {
  it("renders a calm ranked list with initials instead of a podium", async () => {
    const { Leaderboard } = await import("../components/leaderboard");
    const m = (id: string, name: string, weeklyPoints: number) => ({ id, displayName: name, color: "#336699", weeklyPoints, monthlyPoints: 0, totalPoints: 0, excludeFromLeaderboard: false }) as never;
    set({ active: true, role: "child" });
    renderAt("/kid-dashboard", <Leaderboard members={[m("a", "Anna Berg", 12), m("b", "Leon", 30)]} period="week" />);
    expect(screen.getByTestId("fokus-leaderboard-list")).toBeTruthy();
    expect(screen.queryByTestId("podium-rank-1")).toBeNull();
    expect(screen.getByTestId("text-member-name-1").textContent).toBe("Leon");
    expect(document.querySelector("img")).toBeNull();
    cleanup();
    set({});
    renderAt("/kid-dashboard", <Leaderboard members={[m("a", "Anna Berg", 12)]} period="week" />);
    expect(screen.getByTestId("podium-rank-1")).toBeTruthy();
    expect(screen.queryByTestId("fokus-leaderboard-list")).toBeNull();
  });
});
