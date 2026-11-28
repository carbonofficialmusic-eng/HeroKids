// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  hasForeignOverlay,
  isStatusFresh,
  LegacyFinaleProvider,
  isLegacyWinner,
  normalizePrize,
  pushLegacyFinaleBlocker,
  getLegacyFinaleBlockerCount,
  shouldShowIntro,
  shouldShowWinnerCelebration,
  type LegacyFinaleStatus,
} from "@/hooks/useLegacyFinale";

const confettiMock = vi.hoisted(() => Object.assign(vi.fn(), { reset: vi.fn() }));
vi.mock("canvas-confetti", () => ({ default: confettiMock }));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, o?: { name?: string }) => (o?.name ? `${key}:${o.name}` : key),
    i18n: { language: "de" },
  }),
}));
const statusMock = vi.hoisted(() => ({ current: undefined as unknown }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: true, user: { id: "u" } }) }));
vi.mock("@tanstack/react-query", async (orig) => {
  const real = await orig<typeof import("@tanstack/react-query")>();
  return {
    ...real,
    useQuery: (opts: { queryKey: unknown[] }) =>
      opts.queryKey[0] === "/api/legacy-finale"
        ? { data: statusMock.current, dataUpdatedAt: Date.now() + 1000, isError: false, isLoading: false, refetch: vi.fn() }
        : { data: { id: "m-current" } },
  };
});

import { WinnerAvatar } from "@/components/legacy-finale/legacy-winner-medal";
import { LegacyWinnerCelebration, burstOnce } from "@/components/legacy-finale/legacy-winner-celebration";

afterEach(() => { cleanup(); vi.clearAllMocks(); document.body.innerHTML = ""; });

const winner = { eventId: "ev1", memberId: "m-mila", displayName: "Mila Sommer", wonAt: "2026-11-19T10:00:00Z", prize: "Ein Tag im Freizeitpark", acknowledgedAt: null };
const base: LegacyFinaleStatus = {
  enabled: true, prize: "", decisionPending: false, canManage: false, currentMemberId: "m-mila",
  winner, completedMemberNames: [], skinAccessLimited: false,
};

describe("winner celebration display rules", () => {
  it("shows only for the winner's own unacknowledged profile while enabled", () => {
    expect(shouldShowWinnerCelebration(base)).toBe(true);
    expect(shouldShowWinnerCelebration({ ...base, currentMemberId: "m-parent" })).toBe(false);
    expect(shouldShowWinnerCelebration({ ...base, enabled: false })).toBe(false);
    expect(shouldShowWinnerCelebration({ ...base, winner: { ...winner, acknowledgedAt: "2026-11-19T11:00:00Z" } })).toBe(false);
    expect(shouldShowWinnerCelebration({ ...base, winner: null })).toBe(false);
    expect(shouldShowWinnerCelebration(undefined)).toBe(false);
  });
});

describe("live/fresh gating", () => {
  it("never opens from stale, offline, errored or mismatched-profile status", () => {
    const live = { liveMemberId: "m-mila", fresh: true };
    expect(shouldShowWinnerCelebration(base, live)).toBe(true);
    expect(shouldShowWinnerCelebration(base, { ...live, fresh: false })).toBe(false);
    expect(shouldShowWinnerCelebration(base, { ...live, liveMemberId: "m-parent" })).toBe(false);
    expect(shouldShowWinnerCelebration(base, { ...live, liveMemberId: undefined })).toBe(false);
    expect(isStatusFresh({ dataUpdatedAt: 100, resumeAt: 200, isError: false, online: true })).toBe(false);
    expect(isStatusFresh({ dataUpdatedAt: 300, resumeAt: 200, isError: false, online: false })).toBe(false);
    expect(isStatusFresh({ dataUpdatedAt: 300, resumeAt: 200, isError: true, online: true })).toBe(false);
    expect(isStatusFresh({ dataUpdatedAt: 300, resumeAt: 200, isError: false, online: true })).toBe(true);
  });
  it("medal renders nothing outside the provider (no per-avatar query)", () => {
    statusMock.current = base;
    render(<WinnerAvatar memberId="m-mila"><span>x</span></WinnerAvatar>);
    expect(screen.queryByTestId("img-legacy-medal-m-mila")).toBeNull();
  });
  it("confetti stops and resets when cancelled", () => {
    const cancel = burstOnce(10_000);
    const calls = confettiMock.mock.calls.length;
    cancel();
    expect(confettiMock.reset).toHaveBeenCalled();
    expect(confettiMock.mock.calls.length).toBe(calls);
    expect(confettiMock.mock.calls.every((c) => (c[0] as { zIndex: number }).zIndex === 200)).toBe(true);
  });
});

describe("medal ownership", () => {
  it("removes an earned medal when factory reset clears the winner", () => {
    statusMock.current = { ...base };
    const avatar = () => <LegacyFinaleProvider><WinnerAvatar memberId="m-mila"><span>Mila</span></WinnerAvatar></LegacyFinaleProvider>;
    const view = render(avatar());
    expect(screen.getByTestId("img-legacy-medal-m-mila")).toBeTruthy();
    statusMock.current = { ...base, winner: null };
    view.rerender(avatar());
    expect(screen.queryByTestId("img-legacy-medal-m-mila")).toBeNull();
    expect(document.querySelector("[data-legacy-winner]")).toBeNull();
    expect(isLegacyWinner(statusMock.current as LegacyFinaleStatus, "m-mila")).toBe(false);
  });
  it("matches by member id only and survives mode off and acknowledgement", () => {
    expect(isLegacyWinner(base, "m-mila")).toBe(true);
    expect(isLegacyWinner(base, "m-other")).toBe(false);
    expect(isLegacyWinner({ ...base, enabled: false, winner: { ...winner, acknowledgedAt: "x" } }, "m-mila")).toBe(true);
    expect(isLegacyWinner({ ...base, winner: null }, "m-mila")).toBe(false);
    expect(isLegacyWinner(base, undefined)).toBe(false);
  });

  it("renders the medal on the right member and not on a same-named other member", () => {
    statusMock.current = { ...base, enabled: false };
    render(<LegacyFinaleProvider>
      <WinnerAvatar memberId="m-mila"><span>Mila Sommer</span></WinnerAvatar>
      <WinnerAvatar memberId="m-mila-2"><span>Mila Sommer</span></WinnerAvatar>
    </LegacyFinaleProvider>);
    expect(screen.getByTestId("img-legacy-medal-m-mila")).toBeTruthy();
    expect(screen.queryByTestId("img-legacy-medal-m-mila-2")).toBeNull();
  });
});

describe("intro conditions", () => {
  const pending = { ...base, winner: null, decisionPending: true, canManage: true };
  const ok = { starterComplete: true, tourComplete: true, overlayBusy: false };
  it("requires pending decision, manager, completed starter and tour, and a quiet screen", () => {
    expect(shouldShowIntro(pending, ok)).toBe(true);
    expect(shouldShowIntro({ ...pending, canManage: false }, ok)).toBe(false);
    expect(shouldShowIntro({ ...pending, decisionPending: false }, ok)).toBe(false);
    expect(shouldShowIntro(pending, { ...ok, starterComplete: false })).toBe(false);
    expect(shouldShowIntro(pending, { ...ok, tourComplete: false })).toBe(false);
    expect(shouldShowIntro(pending, { ...ok, overlayBusy: true })).toBe(false);
    expect(shouldShowIntro(pending, { ...ok, fresh: false })).toBe(false);
    expect(shouldShowIntro(pending, { ...ok, fresh: true, liveMemberId: "m-child" })).toBe(false);
    expect(shouldShowIntro(pending, { ...ok, fresh: true, liveMemberId: "m-mila" })).toBe(true);
  });
});

describe("queue", () => {
  it("counts running sequences and releases idempotently", () => {
    const release = pushLegacyFinaleBlocker();
    expect(getLegacyFinaleBlockerCount()).toBe(1);
    release(); release();
    expect(getLegacyFinaleBlockerCount()).toBe(0);
  });
  it("treats other dialogs as blocking but ignores its own", () => {
    const own = document.createElement("div");
    own.setAttribute("data-legacy-finale", "winner");
    own.innerHTML = '<div role="dialog"></div>';
    document.body.appendChild(own);
    expect(hasForeignOverlay()).toBe(false);
    const other = document.createElement("div");
    other.setAttribute("role", "alertdialog");
    document.body.appendChild(other);
    expect(hasForeignOverlay()).toBe(true);
  });
  it("trims and caps the prize", () => {
    expect(normalizePrize("  Kino  ")).toBe("Kino");
    expect(normalizePrize("x".repeat(200))).toHaveLength(140);
  });
});

describe("celebration dialog", () => {
  it("renders the hierarchy, prize card and acknowledges via button and Escape but not overlay", () => {
    const onAck = vi.fn();
    render(<LegacyWinnerCelebration open winner={winner} pending={false} error={null} onAcknowledge={onAck} />);
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByTestId("text-legacy-winner-name").textContent).toContain("Mila");
    expect(screen.getByTestId("card-legacy-winner-prize").textContent).toContain("Freizeitpark");
    fireEvent.pointerDown(screen.getByTestId("overlay-legacy-winner"));
    expect(onAck).not.toHaveBeenCalled();
    act(() => { fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" }); });
    expect(onAck).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("button-legacy-winner-ack"));
    expect(onAck).toHaveBeenCalledTimes(2);
  });
  it("hides the prize card without a prize and keeps open with an error after failed ack", () => {
    render(<LegacyWinnerCelebration open winner={{ ...winner, prize: "  " }} pending={false} error="ack failed" onAcknowledge={() => {}} />);
    expect(screen.queryByTestId("card-legacy-winner-prize")).toBeNull();
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByTestId("text-legacy-winner-error").textContent).toBe("ack failed");
  });
});
