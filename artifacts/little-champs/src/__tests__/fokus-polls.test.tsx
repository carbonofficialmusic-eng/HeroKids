// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { afterEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  active: true, ready: true,
  mutate: vi.fn(),
}));
vi.mock("@/hooks/use-fokus", () => ({
  useFokus: () => state, memberInitials: () => "QA",
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/hooks/useWebSocket", () => ({ useWebSocket: vi.fn() }));
vi.mock("@/hooks/use-family-polls", () => ({
  useFamilyPolls: () => ({ polls: [], hasAccess: true, isLoading: false, isError: false, refetch: vi.fn() }),
  useFamilyPollMutations: () => ({ create: { mutate: state.mutate, isPending: false } }),
}));
vi.mock("@/components/family-polls-section", () => ({
  FamilyPollsSection: (props: { variant: string }) => <div data-testid="real-poll-section">{props.variant}</div>,
}));
vi.mock("@/components/family-poll-dialog", () => ({
  FamilyPollDialog: ({ open }: { open: boolean }) => open ? <div role="dialog">Create poll</div> : null,
}));

import { FokusPollsPage } from "../components/fokus/fokus-polls-page";
import { FokusCareSidebar } from "../components/fokus/fokus-care-sidebar";

afterEach(() => { cleanup(); state.active = true; });

function mount(ui: React.ReactNode, path = "/polls") {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(["/api/family-members/current"], { id: "parent", role: "parent", familyName: "QA", displayName: "QA" });
  client.setQueryData(["/api/tasks/pending-count"], { count: 0 });
  const location = memoryLocation({ path, record: true });
  render(<QueryClientProvider client={client}><Router hook={location.hook}>{ui}</Router></QueryClientProvider>);
  return location;
}

describe("Fokus poll destination", () => {
  it("links directly to the Fokus poll page, not the old dashboard anchor", () => {
    mount(<FokusCareSidebar approvals={0} />);
    const link = screen.getByRole("link", { name: "fokus.polls" });
    expect(link.getAttribute("href")).toBe("/polls");
    expect(link.getAttribute("aria-current")).toBe("page");
  });

  it("keeps the Fokus shell and renders the full existing poll section", () => {
    mount(<FokusPollsPage />);
    expect(screen.getByTestId("fokus-polls-page")).toBeTruthy();
    expect(screen.getByTestId("real-poll-section").textContent).toBe("overview");
    fireEvent.click(screen.getByTestId("button-fokus-create-poll"));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(state.mutate).not.toHaveBeenCalled();
  });

  it("falls back to the existing page when Fokus is off", () => {
    state.active = false;
    const location = mount(<FokusPollsPage />);
    expect(screen.queryByTestId("fokus-polls-page")).toBeNull();
    expect(location.history?.at(-1)).toBe("/family-goals");
  });
});
