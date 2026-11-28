// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { URL as NodeURL } from "node:url";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { afterEach, describe, expect, it, vi } from "vitest";

const fokus = vi.hoisted(() => ({ state: { active: true, ready: true, role: "child" as "parent" | "child" | null, eligible: true, ios: true } }));
vi.mock("@/hooks/use-fokus", () => ({ useFokus: () => fokus.state, memberInitials: (n: string) => n.slice(0, 2).toUpperCase() }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (k: string) => k, i18n: { language: "de" } }) }));

import { FokusMemberShell } from "../components/fokus/fokus-member-shell";
import { FokusMemberNav } from "../components/fokus/fokus-member-nav";
import { FokusIosCareTabBar } from "../components/fokus/fokus-ios";
import { resolveFokusRoute } from "../lib/fokus-route-contract";

afterEach(() => cleanup());
const renderAt = (path: string, ui: React.ReactNode) => {
  const [p, q = ""] = path.split("?");
  const mem = memoryLocation({ path: p, searchPath: q, record: true } as any);
  render(<Router hook={mem.hook} searchHook={mem.searchHook}>{ui}</Router>);
  return mem;
};
const shell = (title?: string) => (
  <FokusMemberShell memberName="Mia" groupName="Haus" points={12} totalEarned={40} profile={<button data-testid="profile-position">profile</button>} actions={<button data-testid="real-action">bell</button>} title={title}>
    <div data-testid="content" />
  </FokusMemberShell>
);

describe("iOS member frame", () => {
  it("renders one five-tab nav, one action instance, greeting and points", () => {
    renderAt("/kid-dashboard", <>{shell()}<FokusMemberNav /></>);
    expect(screen.getAllByTestId("nav-fokus-ios")).toHaveLength(1);
    expect(screen.queryByTestId("nav-fokus-member")).toBeNull();
    expect(screen.queryByTestId("nav-fokus-member-board")).toBeNull();
    expect(screen.getByTestId("link-fokus-ios-day").getAttribute("aria-current")).toBe("page");
    for (const k of ["day", "tasks", "rewards", "community"]) expect(screen.getByText(`fokus.iosNav.${k}`)).toBeTruthy();
    expect(screen.getByTestId("text-total-points").textContent).toBe("12");
    expect(screen.getByTestId("link-fokus-ios-chat").getAttribute("href")).toBe("/chat");
    expect(screen.queryByTestId("button-fokus-ios-more")).toBeNull();
    expect(screen.getAllByTestId("real-action")).toHaveLength(1);
    const profile = screen.getByTestId("profile-position");
    expect(profile.parentElement?.classList.contains("fk-brand-identity")).toBe(true);
    expect(profile.nextElementSibling?.textContent).toBe("Little Champs");
    expect(document.querySelector(".fki-top-actions")?.lastElementChild).toBe(screen.getByTestId("real-action"));
    expect(screen.getAllByTestId("profile-position")).toHaveLength(1);
  });
  it("subpages hide the points panel and show the title", () => {
    renderAt("/my-rewards", shell("fokus.m.myRewards"));
    expect(screen.getByTestId("text-fokus-page-title")).toBeTruthy();
    expect(screen.queryByTestId("fokus-member-points")).toBeNull();
    expect(screen.getByTestId("link-fokus-ios-rewards").getAttribute("aria-current")).toBe("page");
  });
  it("opens Chat directly and highlights only its tab", () => {
    renderAt("/kid-dashboard", shell());
    fireEvent.click(screen.getByTestId("link-fokus-ios-chat"));
    expect(screen.getByTestId("link-fokus-ios-chat").getAttribute("aria-current")).toBe("page");
    expect(screen.getByTestId("link-fokus-ios-community").getAttribute("aria-current")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(resolveFokusRoute("/chat", "", "child").kind).toBe("frame");
  });
  it("web Fokus keeps the existing shell", () => {
    fokus.state = { ...fokus.state, ios: false };
    renderAt("/kid-dashboard", shell());
    expect(screen.queryByTestId("nav-fokus-ios")).toBeNull();
    expect(screen.getByTestId("nav-fokus-member-board")).toBeTruthy();
    expect(screen.getByTestId("profile-position").nextElementSibling?.textContent).toBe("Little Champs");
    fokus.state = { ...fokus.state, ios: true };
  });
});

describe("iOS care navigation", () => {
  it("keeps nested Fokus poll and calendar pages without duplicate tabs", () => {
    renderAt("/dashboard", <FokusIosCareTabBar approvals={0} />);
    const hrefs = new Set(screen.getAllByRole("link").map(x => x.getAttribute("href")!));
    expect(hrefs.size).toBe(5);
    for (const nested of ["/polls", "/calendar"]) {
      expect(hrefs.has(nested)).toBe(false);
      expect(resolveFokusRoute(nested, "", "parent").kind).toBe(nested === "/polls" ? "self" : "frame");
    }
    expect(hrefs.has("/chat")).toBe(true);
  });
  it("replaces More with direct Chat while keeping the approvals badge", () => {
    renderAt("/dashboard", <FokusIosCareTabBar approvals={3} />);
    expect(screen.getByTestId("link-fokus-ios-day").getAttribute("aria-current")).toBe("page");
    expect(screen.getByText("3")).toBeTruthy();
    fireEvent.click(screen.getByTestId("link-fokus-ios-chat"));
    expect(screen.getByTestId("link-fokus-ios-chat").getAttribute("aria-current")).toBe("page");
    expect(screen.getByTestId("link-fokus-ios-community").getAttribute("aria-current")).toBeNull();
    expect(screen.queryByTestId("button-fokus-ios-more")).toBeNull();
    expect(screen.queryByTestId("sheet-fokus-ios-more")).toBeNull();
  });
});

describe("iOS CSS scope", () => {
  const css = readFileSync(new NodeURL("../components/fokus/fokus-ios.css", import.meta.url), "utf8");
  it("every rule is native-iOS scoped and keyboard hiding uses the real chat state", () => {
    const selectors = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes[\s\S]*?\}\s*\}/g, "").match(/[^{}]+(?=\{)/g) ?? [];
    for (const s of selectors.map((x) => x.trim()).filter((x) => x && !x.startsWith("@") && !/^(from|to)$/.test(x))) {
      for (const part of s.split(",")) expect(part.trim().startsWith("html.lc-fokus-ios")).toBe(true);
    }
    expect(css).not.toMatch(/input:focus/);
    expect(css).toMatch(/\.lc-chat-page\.is-keyboard-open\) \.fki-tabbar/);
    expect(css).toMatch(/body::before[\s\S]*pointer-events: none/);
    expect(css).toMatch(/html\.lc-fokus-ios #root\s*\{\s*padding-bottom:\s*0 !important/);
    expect(css).toMatch(/html\.lc-fokus-ios #root \.fki-points-sub\s*\{[^}]*font-size:\s*\.9rem !important/);
    expect(css).toMatch(/html\.lc-fokus-ios #root \.fki-points-sub\s*\{[^}]*color:\s*#f2f7f6 !important/);
  });
});
