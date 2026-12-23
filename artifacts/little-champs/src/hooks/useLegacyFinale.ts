import { createContext, createElement, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient, ApiError } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";

/** Local contract types for /api/legacy-finale (kept independent of shared schema). */
export interface LegacyFinaleWinner {
  eventId: string;
  memberId: string;
  displayName: string;
  wonAt: string;
  prize: string;
  acknowledgedAt: string | null;
}

export interface LegacyFinaleStatus {
  enabled: boolean;
  prize: string;
  decisionPending: boolean;
  canManage: boolean;
  currentMemberId: string;
  winner: LegacyFinaleWinner | null;
  completedMemberNames: string[];
  skinAccessLimited: boolean;
}

export interface LegacyFinaleUpdate {
  enabled: boolean;
  prize: string;
  confirmExisting?: boolean;
}

export const LEGACY_FINALE_KEY = "/api/legacy-finale";
export const LEGACY_PRIZE_MAX = 140;
export const LEGACY_FINALE_POLL_MS = 12_000;

export function normalizePrize(prize: string): string {
  return prize.trim().slice(0, LEGACY_PRIZE_MAX);
}

/* ---------- pure decision helpers (unit tested) ---------- */

/** The medal follows the authoritative winner record — independent of mode or acknowledgement. */
export function isLegacyWinner(status: LegacyFinaleStatus | null | undefined, memberId: string | number | null | undefined): boolean {
  if (!status?.winner || memberId === null || memberId === undefined) return false;
  return String(status.winner.memberId) === String(memberId);
}

export function shouldShowWinnerCelebration(
  status: LegacyFinaleStatus | null | undefined,
  live?: { liveMemberId: string | undefined; fresh: boolean },
): boolean {
  if (live && (!live.fresh || !live.liveMemberId || String(status?.currentMemberId) !== live.liveMemberId)) return false;
  if (!status?.enabled || !status.winner) return false;
  if (status.winner.acknowledgedAt) return false;
  return String(status.winner.memberId) === String(status.currentMemberId);
}

export interface IntroContext {
  liveMemberId?: string;
  fresh?: boolean;
  starterComplete: boolean;
  tourComplete: boolean;
  overlayBusy: boolean;
}

export function shouldShowIntro(status: LegacyFinaleStatus | null | undefined, ctx: IntroContext): boolean {
  if (!status?.decisionPending || !status.canManage) return false;
  if (ctx.fresh === false) return false;
  if (ctx.liveMemberId !== undefined && String(status.currentMemberId) !== ctx.liveMemberId) return false;
  return ctx.starterComplete && ctx.tourComplete && !ctx.overlayBusy;
}

/* ---------- query + mutations ---------- */

function useCurrentMemberId(enabled: boolean): string | undefined {
  const { data } = useQuery<{ id: string | number }>({
    queryKey: ["/api/family-members/current"],
    enabled,
    refetchOnMount: false,
  });
  return data?.id !== undefined ? String(data.id) : undefined;
}

export interface LegacyFinaleContextValue {
  data: LegacyFinaleStatus | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => unknown;
  /** Live current member id from /api/family-members/current. */
  liveMemberId: string | undefined;
  /** True only when the status came from a successful fetch after the latest mount/resume while online. */
  fresh: boolean;
}

const EMPTY: LegacyFinaleContextValue = {
  data: undefined, isLoading: false, isError: false, refetch: () => undefined, liveMemberId: undefined, fresh: false,
};
const LegacyFinaleContext = createContext<LegacyFinaleContextValue>(EMPTY);

/** Freshness rule for opening a win: never from stale cache, offline or a mismatched profile. */
export function isStatusFresh(args: { dataUpdatedAt: number; resumeAt: number; isError: boolean; online: boolean }): boolean {
  return args.online && !args.isError && args.dataUpdatedAt > 0 && args.dataUpdatedAt >= args.resumeAt;
}

/** The ONE app-level query/poll. Every consumer reads it via context. */
export function LegacyFinaleProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const memberId = useCurrentMemberId(isAuthenticated);
  const [resume, setResume] = useState(() => ({ memberId, at: Date.now() }));
  const [online, setOnline] = useState(() => typeof navigator === "undefined" ? true : navigator.onLine !== false);
  const query = useQuery<LegacyFinaleStatus>({
    // Member-scoped key: switching profiles immediately fetches a fresh status.
    queryKey: [LEGACY_FINALE_KEY, memberId],
    queryFn: async () => {
      const res = await apiRequest("GET", LEGACY_FINALE_KEY);
      return res.json();
    },
    enabled: isAuthenticated && !!memberId,
    refetchInterval: LEGACY_FINALE_POLL_MS,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    staleTime: 5_000,
    retry: 1,
  });
  const refetchRef = useRef(query.refetch);
  refetchRef.current = query.refetch;

  useEffect(() => {
    const resume = () => {
      if (document.visibilityState === "hidden") return;
      setResume({ memberId, at: Date.now() });
      void refetchRef.current?.();
    };
    const goOnline = () => { setOnline(true); resume(); };
    const goOffline = () => setOnline(false);
    document.addEventListener("visibilitychange", resume);
    document.addEventListener("resume", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      document.removeEventListener("visibilitychange", resume);
      document.removeEventListener("resume", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, [memberId]);
  // Profile switch counts as a resume: require a fresh fetch for the new member.
  useEffect(() => {
    setResume({ memberId, at: Date.now() });
    if (memberId) void refetchRef.current?.();
  }, [memberId]);

  const data = query.data;
  const fresh = resume.memberId === memberId &&
    isStatusFresh({ dataUpdatedAt: query.dataUpdatedAt, resumeAt: resume.at, isError: query.isError, online }) &&
    !!data && data.currentMemberId !== undefined && String(data.currentMemberId) === memberId;

  const value = useMemo<LegacyFinaleContextValue>(() => ({
    data, isLoading: query.isLoading, isError: query.isError, refetch: () => refetchRef.current?.(), liveMemberId: memberId, fresh,
  }), [data, query.isLoading, query.isError, memberId, fresh]);
  return createElement(LegacyFinaleContext.Provider, { value }, children);
}

/** Context reader — no per-consumer query or timer. */
export function useLegacyFinaleStatus(): LegacyFinaleContextValue {
  return useContext(LegacyFinaleContext);
}

export function invalidateLegacyFinale() {
  return queryClient.invalidateQueries({ queryKey: [LEGACY_FINALE_KEY] });
}

export function isExistingCompleteConflict(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === 409 && error.data?.code === "existing_complete";
}

/** Cache the PUT response under its own identity only; other members refetch their own status. */
export function applyLegacyFinaleUpdate(status: LegacyFinaleStatus) {
  // Only the exact responding identity gets this snapshot (canManage is per identity).
  const ownKey = [LEGACY_FINALE_KEY, String(status.currentMemberId)];
  queryClient.setQueryData(ownKey, status);
  void queryClient.invalidateQueries({
    queryKey: [LEGACY_FINALE_KEY],
    predicate: (q) => String(q.queryKey[1]) !== ownKey[1],
  });
}

export function useUpdateLegacyFinale() {
  return useMutation({
    mutationFn: async (body: LegacyFinaleUpdate) => {
      const res = await apiRequest("PUT", LEGACY_FINALE_KEY, { ...body, prize: normalizePrize(body.prize) });
      return (await res.json()) as LegacyFinaleStatus;
    },
    onSuccess: (status) => applyLegacyFinaleUpdate(status),
  });
}

export function useAcknowledgeLegacyWin() {
  return useMutation({
    mutationFn: async (eventId: string) => {
      const res = await apiRequest("POST", `${LEGACY_FINALE_KEY}/ack`, { eventId });
      return res.json() as Promise<{ ok: true }>;
    },
    onSuccess: (_data, eventId) => {
      const now = new Date().toISOString();
      queryClient.setQueriesData<LegacyFinaleStatus>({ queryKey: [LEGACY_FINALE_KEY] }, (old) =>
        old?.winner && old.winner.eventId === eventId ? { ...old, winner: { ...old.winner, acknowledgedAt: now } } : old,
      );
    },
  });
}

/* ---------- celebration queue: other sequences block the finale ---------- */

let blockerCount = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function pushLegacyFinaleBlocker(): () => void {
  blockerCount += 1;
  emit();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    blockerCount = Math.max(0, blockerCount - 1);
    emit();
  };
}

export function getLegacyFinaleBlockerCount() {
  return blockerCount;
}

/** Register a running local sequence (star reveal, legacy reveal, celebrations). */
export function useLegacyFinaleBlocker(active: boolean) {
  useEffect(() => {
    if (!active) return;
    return pushLegacyFinaleBlocker();
  }, [active]);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Any other open dialog in the DOM (Radix dialogs, alert dialogs, tours) blocks us. */
export function hasForeignOverlay(root: ParentNode = document): boolean {
  const nodes = root.querySelectorAll('[role="dialog"], [role="alertdialog"], [data-onboarding-tour], [data-success-celebration], [data-start-skin-choice]');
  for (const node of Array.from(nodes)) {
    if (!(node as Element).closest("[data-legacy-finale]")) return true;
  }
  return false;
}

/**
 * True while any other dialog/sequence is visible. Becomes false only after
 * the screen has been quiet for `settleMs`, so we never stack on a closing one.
 */
export function useOverlayBusy(settleMs = 900): boolean {
  const blockers = useSyncExternalStore(subscribe, getLegacyFinaleBlockerCount, getLegacyFinaleBlockerCount);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let quietSince: number | null = null;
    const check = () => {
      const now = Date.now();
      if (blockers > 0 || hasForeignOverlay()) {
        quietSince = null;
        setBusy(true);
        return;
      }
      if (quietSince === null) quietSince = now;
      setBusy(now - quietSince < settleMs);
    };
    check();
    const id = window.setInterval(check, 300);
    return () => window.clearInterval(id);
  }, [blockers, settleMs]);
  return busy;
}
