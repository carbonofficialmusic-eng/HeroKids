// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FamilyPollsSection } from "../components/family-polls-section";
import { FamilyPollDialog } from "../components/family-poll-dialog";
import type { FamilyPollView } from "@shared/family-polls";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}));

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as any;

const poll: FamilyPollView = {
  id: "p1", question: "Zoo?", kind: "yes_no", options: [{ id: "yes", label: "yes" }, { id: "no", label: "no" }],
  resultsVisibility: "immediate", parentsParticipate: false, createdAt: "2026-01-01T00:00:00Z", closedAt: null,
  ownOptionId: null, canVote: false, eligibleCount: 2, results: { totalVotes: 0, counts: {} },
};
const wrap = (el: any) => render(createElement(QueryClientProvider, { client: new QueryClient() }, el));
const parent = { id: "m1", role: "parent" as const };

describe.each(["parent", "kid"] as const)("%s dashboard result grace period", (variant) => {
  const member: { id: string; role: "child" | "parent" } = { id: variant, role: variant === "kid" ? "child" : "parent" };
  const open: FamilyPollView = {
    ...poll, canVote: true, parentsParticipate: true, ownOptionId: "yes",
    results: { totalVotes: 1, counts: { yes: 1, no: 0 } },
  };
  const closed: FamilyPollView = {
    ...open, closedAt: "2026-10-30T09:00:00Z", canVote: false,
    results: { totalVotes: 2, counts: { yes: 1, no: 1 } },
  };
  function setup(initial: FamilyPollView[], initialMember = member) {
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    const view = (polls: FamilyPollView[], activeMember = initialMember) =>
      createElement(QueryClientProvider, { client },
        createElement(FamilyPollsSection, { member: activeMember, polls, variant }));
    const result = render(view(initial));
    return { ...result, update: (polls: FamilyPollView[], activeMember = initialMember) => result.rerender(view(polls, activeMember)) };
  }
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 30, 12));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    localStorage.clear();
  });

  it("shows the last remote vote, final own selection and outcome immediately for exactly four seconds", () => {
    const { update } = setup([open]);
    // Simulate receipt of a completed state from another device, long after closedAt.
    update([closed]);
    expect(screen.getByTestId("status-poll-p1").textContent).toBe("familyPolls.closed");
    expect(screen.getByTestId("text-poll-count-p1-no").textContent).toContain('"count":1');
    expect(screen.getByTestId("text-poll-own-status-p1").textContent).toContain("familyPolls.yourFinalVote");
    expect(screen.getByTestId("button-vote-p1-yes").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("text-poll-outcome-p1").textContent).toContain("familyPolls.tie");
    expect((screen.getByTestId("button-vote-p1-no") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByTestId(`link-poll-results-${variant}`)).toBeNull();
    act(() => vi.advanceTimersByTime(3_999));
    expect(screen.getByTestId("card-poll-p1")).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByTestId("card-poll-p1")).toBeNull();
    expect(screen.getByTestId(`link-poll-results-${variant}`)).toBeTruthy();
  });

  it("reveals hidden results only on completion, with the final local vote and all voting disabled", () => {
    const { update } = setup([{ ...open, ownOptionId: null, resultsVisibility: "after_close", results: null }]);
    expect(screen.getByTestId("text-poll-hidden-p1")).toBeTruthy();
    expect(screen.queryByTestId("text-poll-count-p1-no")).toBeNull();
    update([{ ...closed, resultsVisibility: "after_close", ownOptionId: "no" }]);
    expect(screen.queryByTestId("text-poll-hidden-p1")).toBeNull();
    expect(screen.getByTestId("text-poll-count-p1-no").textContent).toContain('"count":1');
    expect(screen.getByTestId("button-vote-p1-no").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("text-poll-own-status-p1").textContent).toContain("familyPolls.yourFinalVote");
    expect((screen.getByTestId("button-vote-p1-yes") as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByTestId("button-vote-p1-no") as HTMLButtonElement).disabled).toBe(true);
  });

  it("uses fresh closed data without extending the deadline on repeated updates", () => {
    const { update } = setup([open]);
    update([closed]);
    act(() => vi.advanceTimersByTime(2_000));
    update([{ ...closed, results: { totalVotes: 2, counts: { yes: 2, no: 0 } } }]);
    expect(screen.getByTestId("text-poll-count-p1-yes").textContent).toContain('"count":2');
    expect(screen.getByTestId("text-poll-outcome-p1").textContent).toContain("familyPolls.winner");
    act(() => vi.advanceTimersByTime(1_999));
    update([{ ...closed }]);
    expect(screen.getByTestId("card-poll-p1")).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByTestId("card-poll-p1")).toBeNull();
    update([{ ...closed }]);
    expect(screen.queryByTestId("card-poll-p1")).toBeNull();
  });

  it("expires each completed card independently and leaves other open polls intact", () => {
    const second = { ...open, id: "p2" };
    const third = { ...open, id: "p3" };
    const { update } = setup([open, second, third]);
    update([closed, second, third]);
    act(() => vi.advanceTimersByTime(3_000));
    update([closed, { ...closed, id: "p2" }, third]);
    act(() => vi.advanceTimersByTime(1_000));
    expect(screen.queryByTestId("card-poll-p1")).toBeNull();
    expect(screen.getByTestId("card-poll-p2")).toBeTruthy();
    expect(screen.getByTestId("card-poll-p3")).toBeTruthy();
    act(() => vi.advanceTimersByTime(3_000));
    expect(screen.queryByTestId("card-poll-p2")).toBeNull();
    expect(screen.getByTestId("card-poll-p3")).toBeTruthy();
    expect(screen.queryByTestId(`link-poll-results-${variant}`)).toBeNull();
  });

  it("does not replay initial results or results after returning to the page", () => {
    const { update, unmount } = setup([closed]);
    expect(screen.queryByTestId("card-poll-p1")).toBeNull();
    update([open]);
    update([closed]);
    expect(screen.getByTestId("card-poll-p1")).toBeTruthy();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    setup([closed]);
    expect(screen.queryByTestId("card-poll-p1")).toBeNull();
  });

  it("clears retention and timers on profile changes, even without a React key", () => {
    const { update, unmount } = setup([open]);
    update([closed]);
    update([closed], { ...member, id: "another-member" });
    expect(screen.queryByTestId("card-poll-p1")).toBeNull();
    update([closed], member);
    expect(screen.queryByTestId("card-poll-p1")).toBeNull();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("removes deleted cards and cancels their timers rather than keeping a snapshot", () => {
    const { update } = setup([open]);
    update([closed]);
    update([]);
    expect(screen.queryByTestId("card-poll-p1")).toBeNull();
    expect(screen.queryByTestId(`section-family-polls-${variant}`)).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    update([closed]);
    expect(screen.queryByTestId("card-poll-p1")).toBeNull();
  });

  it("still respects the existing results-link day rule after retention expires", () => {
    localStorage.setItem(`lc-poll-results-viewed:${member.id}`, JSON.stringify({
      [`${closed.id}:${closed.closedAt}`]: "2026-10-29",
    }));
    const { update } = setup([open]);
    update([closed]);
    expect(screen.getByTestId("card-poll-p1")).toBeTruthy();
    act(() => vi.advanceTimersByTime(4_000));
    expect(screen.queryByTestId(`section-family-polls-${variant}`)).toBeNull();
  });
});

describe("family polls UI", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    localStorage.clear();
  });

  it("shows an error with retry instead of vanishing when there are no polls", () => {
    const onRetry = vi.fn();
    wrap(createElement(FamilyPollsSection, { member: parent, polls: [], variant: "parent", isError: true, onRetry }));
    expect(screen.getByTestId("error-family-polls-parent")).toBeTruthy();
    fireEvent.click(screen.getByTestId("button-retry-polls"));
    expect(onRetry).toHaveBeenCalled();
  });

  it.each(["kid", "parent"] as const)("replaces the %s heading row with a results link when all polls are closed", (variant) => {
    wrap(createElement(FamilyPollsSection, { member: parent, polls: [{ ...poll, closedAt: new Date().toISOString() }], variant }));
    expect(screen.getByTestId(`link-poll-results-${variant}`).getAttribute("href")).toBe("/family-goals");
    expect(screen.getByText("familyPolls.showResults")).toBeTruthy();
    expect(screen.queryByText("familyPolls.sectionTitle")).toBeNull();
    expect(screen.queryByTestId(`link-all-polls-${variant}`)).toBeNull();
    expect(screen.queryByText("familyPolls.noOpenPolls")).toBeNull();
  });

  it("retains the heading and voting cards while another poll is still open", () => {
    wrap(createElement(FamilyPollsSection, { member: parent, polls: [poll, { ...poll, id: "closed", closedAt: "2026-01-02T00:00:00Z" }], variant: "parent" }));
    expect(screen.getByText("familyPolls.sectionTitle")).toBeTruthy();
    expect(screen.getByTestId("card-poll-p1")).toBeTruthy();
    expect(screen.queryByTestId("link-poll-results-parent")).toBeNull();
  });

  it("keeps initial and newly completed overview results permanently without a retention timer", () => {
    vi.useFakeTimers();
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    const view = (polls: FamilyPollView[]) => createElement(QueryClientProvider, { client },
      createElement(FamilyPollsSection, { member: parent, polls, variant: "overview" }));
    const closed = { ...poll, closedAt: "2026-01-02T00:00:00Z" };
    const { rerender } = render(view([closed, { ...poll, id: "second" }]));
    rerender(view([closed, { ...closed, id: "second" }]));
    expect(vi.getTimerCount()).toBe(0);
    act(() => vi.advanceTimersByTime(6 * 24 * 60 * 60 * 1000));
    expect(screen.getByTestId("card-poll-p1")).toBeTruthy();
    expect(screen.getByTestId("card-poll-second")).toBeTruthy();
  });

  it.each(["parent", "kid"] as const)("hides unread %s results after 120 hours and restores the link for a new result", (variant) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-27T09:00:00Z"));
    const closedPoll = { ...poll, closedAt: new Date().toISOString() };
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    const view = (polls: FamilyPollView[]) => createElement(QueryClientProvider, { client },
      createElement(FamilyPollsSection, { member: parent, polls, variant }));
    const { rerender } = render(view([closedPoll]));
    act(() => vi.advanceTimersByTime(5 * 24 * 60 * 60 * 1000 - 1));
    expect(screen.getByTestId(`link-poll-results-${variant}`)).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByTestId(`section-family-polls-${variant}`)).toBeNull();
    rerender(view([closedPoll, { ...closedPoll, id: "new-result", closedAt: new Date().toISOString() }]));
    expect(screen.getByTestId(`link-poll-results-${variant}`)).toBeTruthy();
  });

  it.each(["parent", "kid"] as const)("hides the %s results link the day after clicking, then restores it for new results", (variant) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 27, 13));
    const closedPoll = { ...poll, closedAt: "2026-10-27T09:00:00Z" };
    const client = new QueryClient();
    const view = (polls: FamilyPollView[]) => createElement(QueryClientProvider, { client },
      createElement(FamilyPollsSection, { member: parent, polls, variant }));
    const { rerender } = render(view([closedPoll]));
    fireEvent.click(screen.getByTestId(`link-poll-results-${variant}`));
    expect(screen.getByTestId(`link-poll-results-${variant}`)).toBeTruthy();
    act(() => vi.advanceTimersByTime(11 * 60 * 60 * 1000 + 100));
    expect(screen.queryByTestId(`link-poll-results-${variant}`)).toBeNull();
    rerender(view([closedPoll, { ...closedPoll, id: "new-result", closedAt: "2026-10-28T00:00:00Z" }]));
    expect(screen.getByTestId(`link-poll-results-${variant}`)).toBeTruthy();
  });

  it.each(["overview", "parent", "kid"] as const)("shows the heading icon only on dashboards, not in %s overview", (variant) => {
    const { container } = wrap(createElement(FamilyPollsSection, { member: parent, polls: [poll], variant }));
    expect(!!container.querySelector(".lc-polls-subhead-icon")).toBe(variant !== "overview");
    expect(screen.getByText("familyPolls.sectionTitle")).toBeTruthy();
    expect(screen.getByTestId("card-poll-p1")).toBeTruthy();
  });

  it("excluded parent sees the poll without a vote action", () => {
    wrap(createElement(FamilyPollsSection, { member: parent, polls: [poll], variant: "parent" }));
    expect((screen.getByTestId("button-vote-p1-yes") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId("text-poll-own-status-p1").textContent).toBe("familyPolls.parentsNotVoting");
    expect(screen.getByTestId("button-close-poll-p1")).toBeTruthy();
  });

  it("resets the create form after a successful (programmatic) close", () => {
    const onSubmit = vi.fn();
    const props = { onOpenChange: vi.fn(), onSubmit };
    const { rerender } = render(createElement(FamilyPollDialog, { ...props, open: true }));
    fireEvent.change(screen.getByTestId("input-poll-question"), { target: { value: "Kino?" } });
    fireEvent.click(screen.getByTestId("button-submit-poll"));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ question: "Kino?", kind: "yes_no" }));
    rerender(createElement(FamilyPollDialog, { ...props, open: true, isSubmitting: true }));
    expect((screen.getByTestId("fieldset-create-poll") as HTMLFieldSetElement).disabled).toBe(true);
    fireEvent.click(screen.getByTestId("button-cancel-poll"));
    expect(props.onOpenChange).not.toHaveBeenCalled();
    rerender(createElement(FamilyPollDialog, { ...props, open: false }));
    rerender(createElement(FamilyPollDialog, { ...props, open: true }));
    expect((screen.getByTestId("input-poll-question") as HTMLInputElement).value).toBe("");
  });

  it("blocks custom polls with fewer than two answers", () => {
    const onSubmit = vi.fn();
    render(createElement(FamilyPollDialog, { open: true, onOpenChange: vi.fn(), onSubmit }));
    fireEvent.change(screen.getByTestId("input-poll-question"), { target: { value: "Essen?" } });
    fireEvent.click(screen.getByTestId("button-poll-kind-custom"));
    fireEvent.change(screen.getByTestId("input-poll-option-0"), { target: { value: "Pizza" } });
    fireEvent.click(screen.getByTestId("button-submit-poll"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByTestId("text-poll-form-error").textContent).toBe("familyPolls.formError.tooFewOptions");
  });
});
