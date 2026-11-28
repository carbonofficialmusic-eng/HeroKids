// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { afterEach, describe, expect, it, vi } from "vitest";
afterEach(cleanup);

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o && "count" in o ? `${k}:${o.count}` : k), i18n: { language: "de" } }),
}));

import { FokusMemberDay } from "../components/fokus/fokus-member-day";
import { FokusTaskRow } from "../components/fokus/fokus-task-row";

const base = {
  renderRow: (t: { id: string }) => <span data-testid={`row-${t.id}`}>{t.id}</span>,
  filter: "all" as const, onFilterChange: () => {}, appointments: [], todayKey: "2025-01-01",
  pinboard: <div data-testid="pinboard-content">Notizen</div>,
};
const wrap = (ui: React.ReactNode) => render(<Router hook={memoryLocation({ path: "/kid-dashboard" }).hook}>{ui}</Router>);

describe("Fokus member day", () => {
  it("lists open tasks and collapses pending/approved groups behind accessible toggles", () => {
    wrap(<FokusMemberDay {...base} openTasks={[{ id: "a" }]} pendingTasks={[{ id: "p" }]} approvedTasks={[{ id: "x" }, { id: "y" }]} />);
    expect(screen.getByTestId("row-a")).toBeTruthy();
    expect(screen.queryByTestId("row-p")).toBeNull();
    const toggle = screen.getByRole("button", { name: /fokus.m.waiting/ });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByTestId("row-p")).toBeTruthy();
    expect(screen.getByTestId("fokus-day-approved").textContent).toContain("2");
    expect(screen.getByTestId("fokus-day-pending").classList.contains("fk-sum-pending")).toBe(true);
    expect(screen.getByTestId("fokus-day-approved").classList.contains("fk-sum-approved")).toBe(true);
  });
  it("shows a calm empty state and hides empty groups", () => {
    wrap(<FokusMemberDay {...base} openTasks={[]} pendingTasks={[]} approvedTasks={[]} />);
    expect(screen.getByTestId("fokus-day-empty")).toBeTruthy();
    expect(screen.queryByTestId("fokus-day-pending")).toBeNull();
  });
  it("shows appointments above tasks without duplicate goal or reward previews", () => {
    wrap(<FokusMemberDay {...base} appointments={[{ id: "appt", title: "Arzt", dueDate: "2025-01-01", dueTime: "09:00" }]} openTasks={[{ id: "a" }]} pendingTasks={[]} approvedTasks={[]} />);
    expect(screen.getAllByRole("heading").map(heading => heading.textContent)).toEqual(["fokus.m.next", "fokus.m.tasksToday", "pinboard.title"]);
    expect(screen.getByText("Arzt")).toBeTruthy();
    expect(screen.getByText("09:00")).toBeTruthy();
    expect(screen.getByTestId("link-fokus-member-calendar").getAttribute("href")).toBe("/calendar");
    expect(screen.queryByTestId("link-fokus-member-goal")).toBeNull();
    expect(screen.queryByTestId("link-fokus-my-rewards")).toBeNull();
    expect(screen.queryByTestId("button-fokus-request-reward")).toBeNull();
  });
  it("renders the live pinboard slot at the bottom with the notification anchor", () => {
    wrap(<FokusMemberDay {...base} openTasks={[{ id: "a" }]} pendingTasks={[]} approvedTasks={[]} />);
    const pinboard = screen.getByTestId("fokus-day-pinboard");
    expect(pinboard.contains(screen.getByTestId("pinboard-content"))).toBe(true);
    expect(pinboard.id).toBe("pinboard");
    expect(pinboard.parentElement?.lastElementChild).toBe(pinboard);
    expect(screen.getAllByTestId("pinboard-content")).toHaveLength(1);
  });
});

describe("Fokus task row", () => {
  const row = { taskId: "t1", title: "Zimmer", points: 12, recurrence: "daily", completing: false };
  it.each([
    ["open", "fokus.m.statusOpen"],
    ["retry", "fokus.m.statusRetry"],
    ["pending", "fokus.m.waiting"],
    ["approved", "fokus.m.approved"],
    ["unavailable", "fokus.m.statusUnavailable"],
  ] as const)("gives %s its own visible status badge and decorative icon", (state, label) => {
    render(<FokusTaskRow {...row} state={state} actionable={false} onSubmit={() => {}} />);
    const badge = screen.getByTestId("fokus-task-status-t1");
    expect(badge.textContent).toBe(label);
    expect(badge.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
    expect(screen.getByTestId("fokus-task-row-t1").classList.contains(`fk-row-${state}`)).toBe(true);
    expect(document.querySelector(".fk-row-meta")?.textContent).not.toContain(label);
  });
  it("preserves the existing reason for an unavailable task", () => {
    render(<FokusTaskRow {...row} state="unavailable" statusText="Morgen wieder verfügbar" actionable={false} onSubmit={() => {}} />);
    expect(screen.getByTestId("fokus-task-status-t1").textContent).toBe("Morgen wieder verfügbar");
  });
  it("offers a photo submit for proof tasks and delegates to the card handler", () => {
    const onSubmit = vi.fn();
    render(<FokusTaskRow {...row} requiresProof state="open" actionable onSubmit={onSubmit} />);
    const btn = screen.getByTestId("button-fokus-submit-t1");
    expect(btn.textContent).toBe("fokus.m.submitPhoto");
    fireEvent.click(btn);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
  it("never renders a submit button when the card says it is not actionable", () => {
    render(<FokusTaskRow {...row} state="pending" actionable={false} onSubmit={() => {}} />);
    expect(screen.queryByTestId("button-fokus-submit-t1")).toBeNull();
  });
});
