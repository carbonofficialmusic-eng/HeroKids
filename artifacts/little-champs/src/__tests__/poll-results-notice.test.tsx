// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { usePollResultsNotice } from "@/hooks/use-poll-results-notice";
import type { FamilyPollView } from "@shared/family-polls";

const closed = { id: "first", closedAt: "2026-10-27T09:00:00Z" } as FamilyPollView;
const next = { id: "second", closedAt: "2026-10-28T10:00:00Z" } as FamilyPollView;
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 9, 27, 13));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
});

it("keeps unviewed results visible even several days later", () => {
  const { result } = renderHook(() => usePollResultsNotice("parent", [closed], true));
  act(() => vi.advanceTimersByTime(3 * 24 * 60 * 60 * 1000));
  expect(result.current.visible).toBe(true);
});

it("expires unread results exactly 120 hours after closure, including after reload", () => {
  vi.setSystemTime(new Date(closed.closedAt!));
  const first = renderHook(() => usePollResultsNotice("parent", [closed], true));
  act(() => vi.advanceTimersByTime(5 * 24 * 60 * 60 * 1000 - 1));
  expect(first.result.current.visible).toBe(true);
  act(() => vi.advanceTimersByTime(1));
  expect(first.result.current.visible).toBe(false);
  first.unmount();
  const second = renderHook(() => usePollResultsNotice("parent", [closed], true));
  expect(second.result.current.visible).toBe(false);
});

it("keeps results viewed before the five-day deadline until the end of that day", () => {
  vi.setSystemTime(new Date(Date.parse(closed.closedAt!) + 5 * 24 * 60 * 60 * 1000 - 1_000));
  const { result } = renderHook(() => usePollResultsNotice("parent", [closed], true));
  act(() => result.current.markViewed());
  act(() => vi.advanceTimersByTime(1_000));
  expect(result.current.visible).toBe(true);
  act(() => {
    const tomorrow = new Date();
    tomorrow.setHours(24, 0, 0, 100);
    vi.advanceTimersByTime(tomorrow.getTime() - Date.now());
  });
  expect(result.current.visible).toBe(false);
});

it("tracks each unread deadline independently without reviving expired results on click", () => {
  vi.setSystemTime(new Date(Date.parse(closed.closedAt!) + 5 * 24 * 60 * 60 * 1000));
  const { result, rerender } = renderHook(({ polls }) => usePollResultsNotice("parent", polls, true), {
    initialProps: { polls: [closed, next] },
  });
  expect(result.current.visible).toBe(true);
  act(() => result.current.markViewed());
  expect(JSON.parse(localStorage.getItem("lc-poll-results-viewed:parent")!)[`${closed.id}:${closed.closedAt}`]).toBeUndefined();
  rerender({ polls: [closed] });
  expect(result.current.visible).toBe(false);
});

it("rechecks unread expiration when a sleeping browser resumes", () => {
  const { result } = renderHook(() => usePollResultsNotice("child", [closed], true));
  act(() => {
    vi.setSystemTime(new Date(Date.parse(closed.closedAt!) + 5 * 24 * 60 * 60 * 1000));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(result.current.visible).toBe(false);
});

it("keeps the button on the first-view day, then hides it at local midnight", () => {
  const { result } = renderHook(() => usePollResultsNotice("parent", [closed], true));
  act(() => result.current.markViewed());
  expect(result.current.visible).toBe(true);
  act(() => vi.advanceTimersByTime(11 * 60 * 60 * 1000 + 100));
  expect(result.current.visible).toBe(false);
});

it("persists across reloads and never extends the first-view deadline", () => {
  const first = renderHook(() => usePollResultsNotice("parent", [closed], true));
  act(() => first.result.current.markViewed());
  first.unmount();
  vi.setSystemTime(new Date(2026, 9, 28, 8));
  const second = renderHook(() => usePollResultsNotice("parent", [closed], true));
  expect(second.result.current.visible).toBe(false);
  act(() => second.result.current.markViewed());
  expect(second.result.current.visible).toBe(false);
});

it("shows a newly closed poll and gives that result its own first-view day", () => {
  const { result, rerender } = renderHook(({ polls }) => usePollResultsNotice("parent", polls, true), {
    initialProps: { polls: [closed] },
  });
  act(() => result.current.markViewed());
  act(() => vi.advanceTimersByTime(24 * 60 * 60 * 1000));
  expect(result.current.visible).toBe(false);
  rerender({ polls: [closed, next] });
  expect(result.current.visible).toBe(true);
  act(() => result.current.markViewed());
  expect(result.current.visible).toBe(true);
  act(() => vi.advanceTimersByTime(24 * 60 * 60 * 1000));
  expect(result.current.visible).toBe(false);
  rerender({ polls: [next] });
  expect(result.current.visible).toBe(false);
});

it("isolates active profiles and does not treat open polls as new results", () => {
  const { result, rerender } = renderHook(({ memberId, polls }) => usePollResultsNotice(memberId, polls, true), {
    initialProps: { memberId: "parent", polls: [closed] },
  });
  act(() => result.current.markViewed());
  act(() => vi.advanceTimersByTime(24 * 60 * 60 * 1000));
  rerender({ memberId: "parent", polls: [closed, { ...next, closedAt: null }] });
  expect(result.current.visible).toBe(false);
  rerender({ memberId: "child", polls: [closed] });
  expect(result.current.visible).toBe(true);
  rerender({ memberId: "parent", polls: [closed] });
  expect(result.current.visible).toBe(false);
});

it("updates after a sleeping browser resumes on the next day", () => {
  const { result } = renderHook(() => usePollResultsNotice("child", [closed], true));
  act(() => result.current.markViewed());
  act(() => {
    vi.setSystemTime(new Date(2026, 9, 28, 8));
    window.dispatchEvent(new Event("focus"));
  });
  expect(result.current.visible).toBe(false);
});
