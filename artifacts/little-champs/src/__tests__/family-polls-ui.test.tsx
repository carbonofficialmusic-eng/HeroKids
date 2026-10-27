// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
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
    wrap(createElement(FamilyPollsSection, { member: parent, polls: [{ ...poll, closedAt: "2026-01-02T00:00:00Z" }], variant }));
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
