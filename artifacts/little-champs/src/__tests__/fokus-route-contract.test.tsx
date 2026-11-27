// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { FOKUS_CARE_NAV_TARGETS, FOKUS_FRAMED_PAGES, resolveFokusRoute, type FokusRole } from "../lib/fokus-route-contract";
import { fokusMemberHref, FOKUS_MEMBER_VIEWS } from "../components/fokus/fokus-member-nav";
import { readFileSync } from "node:fs";
import { URL as NodeURL } from "node:url";

it("keeps the shared member layout styled outside the original child dashboard", () => {
  const fokusStyles = readFileSync(new NodeURL("../components/fokus/fokus.css", import.meta.url), "utf8");
  expect(fokusStyles).toContain("html.lc-fokus #root .fk-mshell {");
  expect(fokusStyles).not.toContain(".lc-kid-dashboard .fk-mshell");
  expect(fokusStyles).toContain("html.lc-fokus #root .fk-mpoints-sub {");
});

const fokusState = { active: false, ready: true, role: null as FokusRole | null, eligible: false };
vi.mock("@/hooks/use-fokus", () => ({ useFokus: () => fokusState }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (k: string) => k, i18n: { language: "de" } }) }));
vi.mock("@/components/app-loading-screen", () => ({ AppLoadingScreen: () => <div data-testid="loading" /> }));
vi.mock("../components/fokus/fokus-care-frame", () => ({
  FokusCareFrame: ({ title, children }: any) => <div data-testid="care-frame" data-title={title}>{children}</div>,
}));
vi.mock("../components/fokus/fokus-member-frame", () => ({
  FokusMemberFrame: ({ title, children }: any) => <div data-testid="member-frame" data-title={title}>{children}</div>,
}));

import { FokusRoute } from "../components/fokus/fokus-route";
import { LegacyChrome } from "../components/fokus/fokus-embed";

afterEach(() => {
  cleanup();
  window.history.replaceState({}, "", "/");
});

const GAME = ["/rewards", "/kid-dashboard-old", "/skins", "/skins-gallery", "/ios-test"];
const ROLES: FokusRole[] = ["parent", "child"];

/** Follow redirects until a rendered destination; must terminate and never land on a game route. */
function settle(path: string, role: FokusRole) {
  let [p, q] = path.split("?");
  for (let i = 0; i < 4; i++) {
    const r = resolveFokusRoute(p, q ?? "", role);
    if (r.kind !== "redirect") return { path: p, search: q ?? "", res: r };
    [p, q] = r.to.split("?");
  }
  throw new Error(`redirect loop for ${path}`);
}

describe("Fokus deep links", () => {
  it("moves old task anchors to the task page, keeping params and the hash", () => {
    expect(resolveFokusRoute("/dashboard", "action=add-task", "parent", "#task-abc")).toEqual({ kind: "redirect", to: "/tasks?action=add-task#task-abc" });
    expect(resolveFokusRoute("/kid-dashboard", "", "child", "#task-abc")).toEqual({ kind: "redirect", to: "/tasks#task-abc" });
    expect(resolveFokusRoute("/kid-dashboard", "view=tasks", "child", "#task-abc")).toEqual({ kind: "redirect", to: "/tasks#task-abc" });
    expect(resolveFokusRoute("/tasks", "", "child", "#task-abc")).toEqual({ kind: "self" });
  });
  it("sends pinboard links to a view that actually shows the pinboard", () => {
    expect(resolveFokusRoute("/dashboard", "", "parent", "#pinboard")).toEqual({ kind: "self" });
    expect(resolveFokusRoute("/kid-dashboard", "", "child", "#pinboard")).toEqual({ kind: "self" });
    expect(resolveFokusRoute("/kid-dashboard", "view=community", "child", "#pinboard")).toEqual({ kind: "redirect", to: "/kid-dashboard#pinboard" });
    expect(resolveFokusRoute("/dashboard", "view=community", "parent", "#pinboard")).toEqual({ kind: "redirect", to: "/dashboard#pinboard" });
    expect(resolveFokusRoute("/kid-dashboard", "", "parent", "#pinboard")).toEqual({ kind: "redirect", to: "/dashboard#pinboard" });
  });
  it("keeps dashboard query actions when a child is normalized", () => {
    expect(resolveFokusRoute("/dashboard", "view=rewards", "child")).toEqual({ kind: "redirect", to: "/kid-dashboard?view=rewards" });
  });
  it("keeps the admin gate inside Fokus for parents and out of child navigation", () => {
    expect(resolveFokusRoute("/admin", "", "parent").kind).toBe("frame");
    expect(resolveFokusRoute("/admin", "", "child")).toEqual({ kind: "redirect", to: "/kid-dashboard" });
  });
});

describe("Fokus route contract", () => {
  it.each(ROLES)("game aliases never render a game page (%s)", (role) => {
    for (const path of GAME) {
      expect(resolveFokusRoute(path, "", role).kind).toBe("redirect");
      const end = settle(path, role);
      expect(GAME).not.toContain(end.path);
    }
  });
  it("maps aliases to the calm counterpart", () => {
    expect(resolveFokusRoute("/rewards", "", "parent")).toEqual({ kind: "redirect", to: "/rewards-board" });
    expect(resolveFokusRoute("/rewards", "", "child")).toEqual({ kind: "redirect", to: "/kid-dashboard?view=rewards" });
    expect(resolveFokusRoute("/leaderboard", "", "child")).toEqual({ kind: "redirect", to: "/kid-dashboard?view=community" });
    // The ranking is a real feature: parents get the Fokus ranking page, never a redirect away.
    expect(resolveFokusRoute("/leaderboard", "", "parent")).toEqual({ kind: "self" });
    expect(resolveFokusRoute("/kid-dashboard", "view=tasks", "child")).toEqual({ kind: "redirect", to: "/tasks" });
    expect(resolveFokusRoute("/dashboard", "", "child")).toEqual({ kind: "redirect", to: "/kid-dashboard" });
    expect(resolveFokusRoute("/kid-dashboard", "", "parent")).toEqual({ kind: "redirect", to: "/dashboard" });
    expect(resolveFokusRoute("/does-not-exist", "", "parent")).toEqual({ kind: "redirect", to: "/dashboard" });
  });
  it("tasks is a standalone page for both roles", () => {
    for (const role of ROLES) expect(resolveFokusRoute("/tasks", "action=send-points", role).kind).toBe("self");
  });
  it("children never gain parent-only pages", () => {
    for (const p of ["/settings", "/achievements", "/approvals", "/analytics", "/polls"]) {
      expect(settle(p, "child").path).toMatch(/^\/kid-dashboard/);
    }
  });
  it("every care nav target and every framed page renders in Fokus", () => {
    for (const p of [...FOKUS_CARE_NAV_TARGETS, ...Object.keys(FOKUS_FRAMED_PAGES)]) {
      const end = settle(p, "parent");
      expect(end.res.kind === "self" || end.res.kind === "frame").toBe(true);
      expect(GAME).not.toContain(end.path);
    }
  });
  it("every member nav target and back link stays in Fokus", () => {
    for (const v of FOKUS_MEMBER_VIEWS) {
      const end = settle(fokusMemberHref(v), "child");
      expect(end.res.kind).not.toBe("redirect");
    }
    expect(fokusMemberHref("tasks")).toBe("/tasks");
    for (const p of Object.keys(FOKUS_FRAMED_PAGES)) {
      const res = resolveFokusRoute(p, "", "child");
      if (res.kind === "frame" && res.backTo) expect(settle(res.backTo, "child").res.kind).not.toBe("redirect");
    }
  });
});

function renderAt(path: string, ui: React.ReactNode) {
  const mem = memoryLocation({ path, record: true });
  render(<Router hook={mem.hook} searchHook={mem.searchHook}>{ui}</Router>);
  return mem;
}
const Page = () => <div><LegacyChrome><a href="/">legacy back</a></LegacyChrome><p>page body</p></div>;

describe("FokusRoute boundary", () => {
  it.each(["hashchange", "pushState"] as const)("normalizes in-page task fragments after %s without a reload", async (event) => {
    Object.assign(fokusState, { active: true, ready: true, role: "child" });
    window.history.replaceState({}, "", "/kid-dashboard");
    render(<Router><FokusRoute fokus={<p>fokus view</p>}><Page /></FokusRoute></Router>);
    act(() => {
      if (event === "hashchange") {
        window.location.hash = "#task-native-abc";
        window.dispatchEvent(new HashChangeEvent("hashchange"));
      } else {
        window.history.pushState({}, "", "/kid-dashboard#task-native-abc");
      }
    });
    await waitFor(() => expect(window.location.pathname).toBe("/tasks"));
    expect(window.location.hash).toBe("#task-native-abc");
    expect(screen.getByText("fokus view")).toBeTruthy();
    expect(screen.queryByText("legacy back")).toBeNull();
  });
  it("Fokus off / native renders the original page unchanged", () => {
    Object.assign(fokusState, { active: false, ready: true, role: null });
    renderAt("/rewards", <FokusRoute fokus={<p>fokus</p>}><Page /></FokusRoute>);
    expect(screen.getByText("legacy back")).toBeTruthy();
    expect(screen.queryByTestId("care-frame")).toBeNull();
  });
  it("shows nothing but the loader while readiness is unresolved", () => {
    Object.assign(fokusState, { active: false, ready: false, role: null });
    renderAt("/approvals", <FokusRoute><Page /></FokusRoute>);
    expect(screen.getByTestId("loading")).toBeTruthy();
    expect(screen.queryByText("page body")).toBeNull();
  });
  it("parent page renders content-only inside the care frame", () => {
    Object.assign(fokusState, { active: true, ready: true, role: "parent" });
    renderAt("/approvals", <FokusRoute><Page /></FokusRoute>);
    expect(screen.getByTestId("care-frame").getAttribute("data-title")).toBe("fokus.approvals");
    expect(screen.getByText("page body")).toBeTruthy();
    expect(screen.queryByText("legacy back")).toBeNull();
  });
  it("child page renders inside the member frame with a meaningful back link", () => {
    Object.assign(fokusState, { active: true, ready: true, role: "child" });
    renderAt("/my-rewards", <FokusRoute><Page /></FokusRoute>);
    expect(screen.getByTestId("member-frame")).toBeTruthy();
    expect(screen.queryByText("legacy back")).toBeNull();
  });
  it("game alias redirects instead of mounting the legacy page", () => {
    Object.assign(fokusState, { active: true, ready: true, role: "parent" });
    const mem = renderAt("/rewards", <FokusRoute><Page /></FokusRoute>);
    expect(mem.history?.at(-1)).toBe("/rewards-board");
  });
  it("parent /leaderboard renders the Fokus ranking page, not the game dashboard", () => {
    Object.assign(fokusState, { active: true, ready: true, role: "parent" });
    renderAt("/leaderboard", <FokusRoute fokus={<p>fokus ranking</p>}><Page /></FokusRoute>);
    expect(screen.getByText("fokus ranking")).toBeTruthy();
    expect(screen.queryByText("legacy back")).toBeNull();
  });
});
