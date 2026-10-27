// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { FamilyPollCard } from "../components/family-poll-card";
import { pollOutcome, validatePollForm, familyPollsKey } from "../lib/family-polls";
import type { FamilyPollView } from "@shared/family-polls";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}));

const base: FamilyPollView = {
  id: "p1", question: "Pizza?", kind: "custom",
  options: [{ id: "a", label: "Pizza" }, { id: "b", label: "Pasta" }],
  resultsVisibility: "immediate", parentsParticipate: true, createdAt: "2026-01-01T00:00:00Z",
  closedAt: null, ownOptionId: null, canVote: true, eligibleCount: 3,
  results: { totalVotes: 2, counts: { a: 1, b: 1 } },
};
const renderCard = (poll: Partial<FamilyPollView>, isParent = false) => {
  const h = { onVote: vi.fn(), onClose: vi.fn(), onDelete: vi.fn() };
  render(createElement(FamilyPollCard, { poll: { ...base, ...poll }, isParent, ...h }));
  return h;
};

describe("family polls", () => {
  afterEach(cleanup);

  it("validates custom answers", () => {
    expect(validatePollForm(" ", "yes_no", [])).toBe("question");
    expect(validatePollForm("Q", "custom", ["A", ""])).toBe("tooFewOptions");
    expect(validatePollForm("Q", "custom", ["A", "B", " "])).toBe("emptyOption");
    expect(validatePollForm("Q", "custom", ["Eis", " eis "])).toBe("duplicateOption");
    expect(validatePollForm("Q", "custom", ["A", "B"])).toBeNull();
  });

  it("scopes cache keys per member", () => {
    expect(familyPollsKey("m1")).not.toEqual(familyPollsKey("m2"));
  });

  it("computes tie, winner and no votes", () => {
    expect(pollOutcome(base)).toEqual({ state: "tie", optionIds: ["a", "b"] });
    expect(pollOutcome({ ...base, results: { totalVotes: 1, counts: { b: 1 } } })).toEqual({ state: "winner", optionIds: ["b"] });
    expect(pollOutcome({ ...base, results: { totalVotes: 0, counts: {} } }).state).toBe("none");
    expect(pollOutcome({ ...base, results: null }).state).toBe("hidden");
  });

  it("shows no counts while results are hidden", () => {
    renderCard({ results: null, resultsVisibility: "after_close" });
    expect(screen.queryByTestId("text-poll-count-p1-a")).toBeNull();
    expect(screen.getByTestId("text-poll-hidden-p1")).toBeTruthy();
  });

  it("votes and marks own choice", () => {
    const h = renderCard({});
    fireEvent.click(screen.getByTestId("button-vote-p1-b"));
    expect(h.onVote).toHaveBeenCalledWith("b");
    cleanup();
    renderCard({ ownOptionId: "a" });
    expect(screen.getByTestId("button-vote-p1-a").getAttribute("aria-pressed")).toBe("true");
  });

  it("parents without participation get no vote action and no admin for kids", () => {
    renderCard({ canVote: false, parentsParticipate: false }, true);
    expect((screen.getByTestId("button-vote-p1-a") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId("text-poll-own-status-p1").textContent).toBe("familyPolls.parentsNotVoting");
    cleanup();
    renderCard({});
    expect(screen.queryByTestId("button-close-poll-p1")).toBeNull();
    expect(screen.queryByTestId("button-delete-poll-p1")).toBeNull();
  });

  it("close requires confirmation", () => {
    const h = renderCard({}, true);
    fireEvent.click(screen.getByTestId("button-close-poll-p1"));
    expect(h.onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("button-confirm-poll-action"));
    expect(h.onClose).toHaveBeenCalledTimes(1);
  });

  it("closed polls show tie and no-votes outcomes and lock voting", () => {
    renderCard({ closedAt: "2026-01-02T00:00:00Z" });
    expect(screen.getByTestId("text-poll-outcome-p1").textContent).toContain("familyPolls.tie");
    expect(screen.getByTestId("status-poll-p1").textContent).toBe("familyPolls.closed");
    expect((screen.getByTestId("button-vote-p1-a") as HTMLButtonElement).disabled).toBe(true);
    cleanup();
    renderCard({ closedAt: "2026-01-02T00:00:00Z", results: { totalVotes: 0, counts: {} } });
    expect(screen.getByTestId("text-poll-outcome-p1").textContent).toBe("familyPolls.noVotes");
  });
});
