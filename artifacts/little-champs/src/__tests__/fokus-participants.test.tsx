// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { FokusParticipants } from "../components/fokus/fokus-participants";
import { FokusTaskRow } from "../components/fokus/fokus-task-row";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
afterEach(cleanup);

const members = [
  { memberId: "a", displayName: "Anna", status: "approved", dailyProgress: 1 },
  { memberId: "b", displayName: "Ben", status: "pending", dailyProgress: 2 },
  { memberId: "c", displayName: "Clara", status: "rejected", dailyProgress: 0 },
  { memberId: "d", displayName: "David", dailyProgress: 3 },
];

describe("Fokus member and daily progress displays", () => {
  it("puts the active member first, shows three, and expands remaining members", () => {
    render(<FokusParticipants members={members} currentMemberId="d" />);
    expect(screen.getByTestId("fokus-participants").querySelector(".fk-participants-list")?.firstElementChild?.textContent).toBe("David");
    expect(screen.queryByText(/Clara/)).toBeNull();
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByText(/Clara/)).toBeTruthy();
    expect(document.querySelector(".fk-participant-approved")?.textContent).toContain("Anna");
    expect(document.querySelector(".fk-participant-pending")?.textContent).toContain("Ben");
  });
  it("shows each member's own segmented daily progress", () => {
    render(<FokusParticipants members={members} dailyTarget={3} />);
    expect(screen.getByLabelText("Anna: 1 von 3 erledigt").textContent).toContain("✓23");
    expect(screen.getByLabelText("Ben: 2 von 3 erledigt").textContent).toContain("✓✓3");
  });
  it("shows progress segments on unassigned repeatable rows too", () => {
    render(<FokusTaskRow taskId="daily" title="Test" points={3} recurrence="daily" state="open" actionable completing={false} onSubmit={() => {}} dailyProgress={{ done: 1, target: 3 }} />);
    expect(screen.getByTestId("fokus-daily-progress-daily").textContent).toContain("✓23");
    expect(screen.getByTestId("fokus-daily-progress-daily").textContent).toContain("1/3×");
  });
  it("removes the empty game hero only inside the Fokus frame", () => {
    const css = readFileSync("src/components/fokus/fokus-embed.css", "utf8");
    expect(css).toContain("html.lc-fokus .fk-embed .lc-family-goals-overview-header { display: none; }");
    expect(css).toContain(".lc-family-goals-overview-header + * { margin-top: 0 !important; }");
  });
});
