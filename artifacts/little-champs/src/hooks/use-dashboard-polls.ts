import { useEffect, useState } from "react";
import type { FamilyPollView } from "@shared/family-polls";

const RESULT_DISPLAY_MS = 8_000;

interface DisplayState {
  scope: string;
  polls: readonly FamilyPollView[];
  openIds: Set<string>;
  deadlines: Map<string, number>;
}

/** Only retain transitions observed on this dashboard, never historical results. */
export function useDashboardPolls(
  memberId: string,
  polls: readonly FamilyPollView[],
  enabled: boolean,
) {
  const scope = `${memberId}:${enabled}`;
  const [stored, setStored] = useState<DisplayState>(() => ({
    scope, polls, openIds: new Set(enabled ? polls.filter(p => !p.closedAt).map(p => p.id) : []),
    deadlines: new Map(),
  }));
  let display = stored;

  // Adjust this component's state during render so a closed result replaces the
  // open card immediately, without a frame showing the results link instead.
  if (stored.scope !== scope || stored.polls !== polls) {
    const sameScope = stored.scope === scope;
    const deadlines = new Map<string, number>();
    const now = Date.now();
    if (enabled && sameScope) {
      for (const poll of polls) {
        if (!poll.closedAt) continue;
        const deadline = stored.deadlines.get(poll.id);
        if (deadline !== undefined) {
          if (deadline > now) deadlines.set(poll.id, deadline);
        } else if (stored.openIds.has(poll.id)) {
          // Receipt time, not closedAt: another device may have closed it earlier.
          deadlines.set(poll.id, now + RESULT_DISPLAY_MS);
        }
      }
    }
    display = {
      scope, polls, deadlines,
      openIds: new Set(enabled ? polls.filter(p => !p.closedAt).map(p => p.id) : []),
    };
    setStored(display);
  }

  const { deadlines } = display;
  useEffect(() => {
    if (!deadlines.size) return;
    const nextDeadline = Math.min(...deadlines.values());
    // Refetches may reschedule this timer, but never change the fixed deadline.
    const timer = setTimeout(() => {
      setStored(current => ({
        ...current,
        deadlines: new Map([...current.deadlines].filter(([, deadline]) => deadline > Date.now())),
      }));
    }, Math.max(0, nextDeadline - Date.now()));
    return () => clearTimeout(timer);
  }, [deadlines]);

  // Always render the newest server data, not a snapshot of the open poll.
  return polls.filter(poll => !poll.closedAt || deadlines.has(poll.id));
}
