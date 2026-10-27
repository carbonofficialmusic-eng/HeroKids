import { useEffect, useState } from "react";
import type { FamilyPollView } from "@shared/family-polls";

type SeenResults = Record<string, string>;
const changeEvent = "lc-poll-results-viewed";
const storageKey = (memberId: string) => `lc-poll-results-viewed:${memberId}`;
const resultKey = (poll: FamilyPollView) => `${poll.id}:${poll.closedAt}`;

/** Calendar day on this device, not a rolling 24-hour window or a UTC date. */
function localDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function readSeen(memberId: string): SeenResults {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey(memberId)) ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([, day]) =>
      typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)));
  } catch (error) {
    console.warn("Could not read viewed poll results", error);
    return {};
  }
}

/** Notice dismissal is local to this device and isolated by active member. */
export function usePollResultsNotice(memberId: string, polls: readonly FamilyPollView[], enabled: boolean) {
  const [, refresh] = useState(0);
  const closed = polls.filter(poll => poll.closedAt);
  const seen = enabled ? readSeen(memberId) : {};
  const today = localDay();
  const visible = closed.some(poll => !seen[resultKey(poll)] || seen[resultKey(poll)] >= today);
  const hasClosed = closed.length > 0;

  useEffect(() => {
    if (!enabled || !hasClosed) return;
    let timer: ReturnType<typeof setTimeout>;
    const scheduleMidnight = () => {
      clearTimeout(timer);
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      timer = setTimeout(() => {
        refresh(value => value + 1);
        scheduleMidnight();
      }, midnight.getTime() - now.getTime() + 50);
    };
    const update = () => {
      refresh(value => value + 1);
      scheduleMidnight();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey(memberId) || event.key === null) update();
    };
    scheduleMidnight();
    window.addEventListener("storage", onStorage);
    window.addEventListener(changeEvent, update);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(changeEvent, update);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [memberId, enabled, hasClosed]);

  const markViewed = () => {
    if (!enabled) return;
    const next = readSeen(memberId);
    const day = localDay();
    // Repeated clicks never postpone the first-view deadline.
    for (const poll of closed) next[resultKey(poll)] ??= day;
    try {
      localStorage.setItem(storageKey(memberId), JSON.stringify(next));
      window.dispatchEvent(new Event(changeEvent));
    } catch (error) {
      // Keep the notice visible if this browser cannot persist its dismissal.
      console.warn("Could not save viewed poll results", error);
    }
  };

  return { visible, markViewed };
}
