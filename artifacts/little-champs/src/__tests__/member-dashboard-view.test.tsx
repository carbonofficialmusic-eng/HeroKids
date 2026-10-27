// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { memberDashboardViewKey, useMemberDashboardView } from "@/hooks/use-member-dashboard-view";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

it("keeps opposite choices for two children across member switches and reloads", () => {
  const { result, rerender, unmount } = renderHook(
    ({ id }) => useMemberDashboardView(id), { initialProps: { id: "child-a" } },
  );
  act(() => result.current[1]("grid"));
  expect(result.current[0]).toBe("grid");
  rerender({ id: "child-b" });
  expect(result.current[0]).toBe("list");
  act(() => result.current[1]("list"));
  rerender({ id: "child-a" });
  expect(result.current[0]).toBe("grid");
  expect(localStorage.getItem(memberDashboardViewKey("child-b"))).toBe("list");
  unmount();
  const reload = renderHook(() => useMemberDashboardView("child-a"));
  expect(reload.result.current[0]).toBe("grid");
});

it("loads a profile's own choice immediately without overwriting it during rapid switches", () => {
  localStorage.setItem(memberDashboardViewKey("a"), "list");
  localStorage.setItem(memberDashboardViewKey("b"), "grid");
  const { result, rerender } = renderHook(({ id }) => useMemberDashboardView(id), { initialProps: { id: "a" } });
  for (const id of ["b", "a", "b", "a"]) {
    rerender({ id });
    expect(result.current[0]).toBe(id === "a" ? "list" : "grid");
  }
  expect(localStorage.getItem(memberDashboardViewKey("b"))).toBe("grid");
});

it("separates parents and children, while sharing the same member's choice across mounted dashboards", () => {
  const child = renderHook(() => useMemberDashboardView("child"));
  const parent = renderHook(() => useMemberDashboardView("parent"));
  const sameParent = renderHook(() => useMemberDashboardView("parent"));
  act(() => parent.result.current[1]("grid"));
  expect(child.result.current[0]).toBe("list");
  expect(sameParent.result.current[0]).toBe("grid");
  act(() => child.result.current[1]("grid"));
  act(() => parent.result.current[1]("list"));
  expect(child.result.current[0]).toBe("grid");
});

it("never adopts an unowned legacy global setting or persists before identity is known", () => {
  localStorage.setItem("herokids_dashboard_view", "grid");
  localStorage.setItem("herokids_kid_dashboard_view", "grid");
  const { result, rerender } = renderHook(
    ({ id }: { id: string | undefined }) => useMemberDashboardView(id),
    { initialProps: { id: undefined } as { id: string | undefined } },
  );
  act(() => result.current[1]("grid"));
  expect(localStorage.length).toBe(2);
  rerender({ id: "new-member" });
  expect(result.current[0]).toBe("list");
  act(() => result.current[1]("grid"));
  rerender({ id: undefined });
  expect(result.current[0]).toBe("list");
  rerender({ id: "new-member" });
  expect(result.current[0]).toBe("grid");
});

it("reacts to changes from another tab and falls back to list for invalid stored values", () => {
  localStorage.setItem(memberDashboardViewKey("a"), "invalid");
  const { result } = renderHook(() => useMemberDashboardView("a"));
  expect(result.current[0]).toBe("list");
  act(() => {
    localStorage.setItem(memberDashboardViewKey("a"), "grid");
    window.dispatchEvent(new StorageEvent("storage", { key: memberDashboardViewKey("a"), newValue: "grid" }));
  });
  expect(result.current[0]).toBe("grid");
});

it("wires both real dashboards to the active rather than the real signed-in member", () => {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  for (const page of ["dashboard", "kid-dashboard"]) {
    const source = readFileSync(path.resolve(dir, `../pages/${page}.tsx`), "utf8");
    expect(source).toContain("useMemberDashboardView(member?.id)");
    expect(source).not.toContain('localStorage.setItem("herokids_dashboard_view"');
    expect(source).not.toContain('localStorage.setItem("herokids_kid_dashboard_view"');
  }
});
