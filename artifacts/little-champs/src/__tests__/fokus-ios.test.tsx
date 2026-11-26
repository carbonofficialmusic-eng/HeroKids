// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { URL as NodeURL } from "node:url";
import { Plus } from "lucide-react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { afterEach, describe, expect, it, vi } from "vitest";

const fokus = vi.hoisted(() => ({ state: { active: true, ready: true, role: "child" as "parent" | "child" | null, eligible: true, ios: true } }));
vi.mock("@/hooks/use-fokus", () => ({ useFokus: () => fokus.state, memberInitials: (n: string) => n.slice(0, 2).toUpperCase() }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (k: string) => k, i18n: { language: "de" } }) }));

import { FokusMemberShell } from "../components/fokus/fokus-member-shell";
import { FokusMemberNav } from "../components/fokus/fokus-member-nav";
import { FokusIosCareTabBar, IOS_CARE_MORE, IOS_CARE_TABS, IOS_MEMBER_MORE } from "../components/fokus/fokus-ios";
import { FOKUS_CARE_NAV_TARGETS, resolveFokusRoute } from "../lib/fokus-route-contract";

afterEach(() => cleanup());
const renderAt = (path: string, ui: React.ReactNode) => {
  const [p, q = ""] = path.split("?");
  const mem = memoryLocation({ path: p, searchPath: q, record: true } as any);
  render(<Router hook={mem.hook} searchHook={mem.searchHook}>{ui}</Router>);
  return mem;
};
const shell = (title?: string) => (
  <FokusMemberShell memberName="Mia" groupName="Haus" points={12} totalEarned={40} actions={<button data-testid="real-action">bell</button>} title={title}>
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
    for (const k of ["day", "tasks", "rewards", "community", "more"]) expect(screen.getByText(`fokus.iosNav.${k}`)).toBeTruthy();
    expect(screen.getByTestId("text-total-points").textContent).toBe("12");
    fireEvent.click(screen.getByTestId("button-fokus-ios-more"));
    expect(screen.getByTestId("sheet-fokus-ios-more")).toBeTruthy();
    expect(screen.getAllByTestId("real-action")).toHaveLength(1);
  });
  it("subpages hide the points panel and show the title", () => {
    renderAt("/my-rewards", shell("fokus.m.myRewards"));
    expect(screen.getByTestId("text-fokus-page-title")).toBeTruthy();
    expect(screen.queryByTestId("fokus-member-points")).toBeNull();
    expect(screen.getByTestId("link-fokus-ios-rewards").getAttribute("aria-current")).toBe("page");
  });
  it("provides a modal More sheet that closes with Escape and returns focus", async () => {
    renderAt("/kid-dashboard", shell());
    const trigger = screen.getByTestId("button-fokus-ios-more");
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog").getAttribute("aria-modal")).toBe("true");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("sheet-fokus-ios-more")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });
  it("member More targets stay framed for children", () => {
    for (const { href } of IOS_MEMBER_MORE) expect(resolveFokusRoute(href, "", "child").kind).toBe("frame");
  });
  it("omits duplicate poll and appointment entries from the member More menu", () => {
    renderAt("/kid-dashboard", shell());
    fireEvent.click(screen.getByTestId("button-fokus-ios-more"));
    const sheet = screen.getByTestId("sheet-fokus-ios-more");
    expect(sheet.querySelector('a[href="/calendar"], a[href="/polls"]')).toBeNull();
    expect(sheet.querySelector('a[href="/family-goals"]')).toBeTruthy();
    expect(screen.getByTestId("link-fokus-ios-tasks")).toBeTruthy();
  });
  it("web Fokus keeps the existing shell", () => {
    fokus.state = { ...fokus.state, ios: false };
    renderAt("/kid-dashboard", shell());
    expect(screen.queryByTestId("nav-fokus-ios")).toBeNull();
    expect(screen.getByTestId("nav-fokus-member-board")).toBeTruthy();
    fokus.state = { ...fokus.state, ios: true };
  });
});

describe("iOS care navigation", () => {
  it("keeps primary care destinations and the nested Fokus poll and calendar pages", () => {
    const hrefs = new Set([...IOS_CARE_TABS, ...IOS_CARE_MORE].map((x) => x.href.split("#")[0]));
    for (const target of FOKUS_CARE_NAV_TARGETS.filter(href => !["/polls", "/calendar"].includes(href))) expect(hrefs.has(target)).toBe(true);
    for (const nested of ["/polls", "/calendar"]) {
      expect(hrefs.has(nested)).toBe(false);
      expect(resolveFokusRoute(nested, "", "parent").kind).toBe(nested === "/polls" ? "self" : "frame");
    }
    for (const h of hrefs) expect(resolveFokusRoute(h, "", "parent").kind).not.toBe("redirect");
  });
  it("runs real frame actions and closes the sheet", () => {
    const run = vi.fn();
    renderAt("/dashboard", <FokusIosCareTabBar approvals={3} actions={[{ id: "new-task", icon: Plus, label: "x", run }]} />);
    expect(screen.getByTestId("link-fokus-ios-dashboard").getAttribute("aria-current")).toBe("page");
    expect(screen.getByText("3")).toBeTruthy();
    fireEvent.click(screen.getByTestId("button-fokus-ios-more"));
    fireEvent.click(screen.getByTestId("button-fokus-ios-action-new-task"));
    expect(run).toHaveBeenCalledOnce();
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
