// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";

const state = vi.hoisted(() => ({
  mutate: vi.fn(),
  navigate: vi.fn(),
  member: {
    id: "settings-parent", role: "parent", displayName: "Test Parent",
    familyName: "Test Family", activeSkinId: null, avatarUrl: null,
    totalPoints: 100, totalEarned: 100, isPaused: false,
  },
  family: {
    familyName: "Test Family", joinCode: "TESTCODE", subscriptionTier: "free",
    subscriptionStatus: "inactive", trialStartedAt: null, trialEndsAt: null,
    language: "de", timezone: "Europe/Berlin", showLeaderboard: false,
    weeklyPrize: "Weekly test prize", monthlyPrize: "Monthly test prize",
    skinCardCost: 60, childPushQuietEnabled: true,
    childPushQuietStart: "20:00", childPushQuietEnd: "07:00",
    singleDeviceMode: false,
  },
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "settings-user", email: "settings@example.test" } }),
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/lib/platform", () => ({ isNativePlatform: () => false }));
vi.mock("@/lib/skins", () => ({ getAvatarUrl: () => "" }));
vi.mock("wouter", () => ({
  useLocation: () => ["/settings", state.navigate],
  Link: ({ href, children }: { href: string; children: React.ReactNode }) =>
    <a href={href}>{children}</a>,
}));
vi.mock("@/lib/queryClient", () => ({
  apiRequest: vi.fn(),
  queryClient: { invalidateQueries: vi.fn(), setQueryData: vi.fn() },
  ApiError: class ApiError extends Error {},
}));
vi.mock("@tanstack/react-query", () => ({
  useQuery: ({ queryKey }: { queryKey: string[] }) => ({
    data: queryKey[0] === "/api/families/settings"
      ? state.family
      : queryKey[0] === "/api/family-members"
        ? [state.member]
        : state.member,
    isLoading: false,
  }),
  useMutation: () => ({ mutate: state.mutate, isPending: false }),
}));
vi.mock("@/components/add-member-dialog", () => ({ AddMemberDialog: () => null }));
vi.mock("@/components/member-onboarding-modal", () => ({ MemberOnboardingModal: () => null }));
vi.mock("@/components/edit-member-dialog", () => ({ EditMemberDialog: () => null }));
vi.mock("@/components/member-pause-dialog", () => ({ MemberPauseDialog: () => null }));
vi.mock("@/components/device-link-dialog", () => ({ DeviceLinkDialog: () => null }));
vi.mock("@/components/tv-approve-dialog", () => ({ TvApproveDialog: () => null }));
vi.mock("@/components/google-calendar-settings", () => ({
  GoogleCalendarSettings: () => <div data-testid="calendar-settings">Calendar</div>,
}));

import Settings from "@/pages/settings";
import { SettingsDisclosure } from "@/components/settings/settings-layout";

const openSection = (name: string) => fireEvent.click(
  screen.getAllByRole("button", { name }).find(button => button.hasAttribute("data-testid")
    && button.getAttribute("data-testid")?.startsWith("nav-settings-"))!,
);

beforeEach(async () => {
  await i18n.changeLanguage("de");
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  state.mutate.mockClear();
  state.navigate.mockClear();
  state.member.role = "parent";
  state.family.childPushQuietEnabled = true;
  state.family.showLeaderboard = false;
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState({}, "", "/settings");
});

describe("Settings organization preserves existing safety boundaries", () => {
  it("shows exactly six categories in the specified order", () => {
    render(<Settings />);
    expect(screen.getByRole("heading", { name: "Einstellungen", level: 1 })).toBeTruthy();
    expect(screen.getAllByTestId(/^nav-settings-/).map(tab => tab.textContent)).toEqual([
      "Familie & Mitglieder", "Aufgaben & Motivation", "Benachrichtigungen",
      "App & Verbindungen", "Konto & Sicherheit", "Hilfe & Infos",
    ]);
    expect(state.mutate).not.toHaveBeenCalled();
  });

  it("keeps family reset separate from account deletion and trial start", () => {
    render(<Settings />);
    expect(screen.getByTestId("button-factory-reset")).toBeTruthy();
    expect(screen.getByTestId("button-copy-join-code")).toBeTruthy();
    expect(screen.queryByTestId("button-delete-account")).toBeNull();
    expect(screen.queryByTestId("button-settings-start-trial")).toBeNull();
    expect(screen.queryByTestId("button-connect-family-tv")).toBeNull();
    fireEvent.click(screen.getByTestId("button-factory-reset"));
    expect(screen.getByTestId("dialog-factory-reset")).toBeTruthy();
    expect((screen.getByTestId("button-confirm-reset") as HTMLButtonElement).disabled).toBe(true);
    expect(state.mutate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("button-cancel-reset"));
    expect(screen.queryByTestId("dialog-factory-reset")).toBeNull();
  });

  it("places the trial and guarded account deletion under account and security", () => {
    render(<Settings />);
    openSection("Konto & Sicherheit");
    expect(screen.getByTestId("button-settings-start-trial")).toBeTruthy();
    expect(screen.getByTestId("switch-single-device-mode")).toBeTruthy();
    expect(screen.queryByTestId("button-factory-reset")).toBeNull();
    fireEvent.click(screen.getByTestId("button-delete-account"));
    const dialog = screen.getByTestId("dialog-delete-account");
    expect(dialog.textContent).toContain("Deine Familienmitglieder, Aufgaben und Punkte bleiben erhalten");
    expect((screen.getByTestId("button-confirm-delete-account") as HTMLButtonElement).disabled).toBe(true);
    const confirmation = dialog.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(confirmation.checked).toBe(false);
    expect(state.mutate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("button-cancel-delete-account"));
    expect(screen.queryByTestId("dialog-delete-account")).toBeNull();
  });

  it("places TV and calendar connections with language and timezone", () => {
    render(<Settings />);
    openSection("App & Verbindungen");
    expect(screen.queryByTestId("calendar-settings")).toBeNull();
    fireEvent.click(screen.getByTestId("button-toggle-google-calendar"));
    expect(screen.getByTestId("calendar-settings")).toBeTruthy();
    expect(screen.getByTestId("button-connect-family-tv")).toBeTruthy();
    expect(screen.getByTestId("select-language")).toBeTruthy();
    expect(screen.getByTestId("select-timezone")).toBeTruthy();
    expect(screen.queryByTestId("button-delete-account")).toBeNull();
    expect(screen.queryByTestId("button-factory-reset")).toBeNull();
    expect(state.mutate).not.toHaveBeenCalled();
  });

  it("keeps participants and prizes editable even when children cannot see the leaderboard", () => {
    render(<Settings />);
    openSection("Aufgaben & Motivation");
    expect(screen.getByTestId("switch-show-leaderboard").getAttribute("aria-checked")).toBe("false");
    expect(screen.getByTestId("slider-skin-card-cost")).toBeTruthy();
    expect(screen.queryByTestId("input-weekly-prize")).toBeNull();
    fireEvent.click(screen.getByTestId("button-toggle-leaderboard-participants"));
    expect(screen.getByTestId("switch-leaderboard-inclusion-settings-parent")).toBeTruthy();
    fireEvent.click(screen.getByTestId("button-toggle-leaderboard-prizes"));
    expect((screen.getByTestId("input-weekly-prize") as HTMLInputElement).value).toBe("Weekly test prize");
    expect(screen.getByTestId("switch-leaderboard-inclusion-settings-parent")).toBeTruthy();
    expect(state.mutate).not.toHaveBeenCalled();
  });

  it("orders notification switches and preserves stored quiet hours when disabled", () => {
    state.family.childPushQuietEnabled = false;
    render(<Settings />);
    openSection("Benachrichtigungen");
    expect(screen.getAllByTestId(/^switch-push/).map(item => item.getAttribute("data-testid"))).toEqual([
      "switch-pushTasks", "switch-pushRewards", "switch-pushChat", "switch-pushPinboard",
    ]);
    expect(screen.queryByTestId("input-child-push-quiet-start")).toBeNull();
    expect(state.family.childPushQuietStart).toBe("20:00");
    expect(state.family.childPushQuietEnd).toBe("07:00");
    expect(state.mutate).not.toHaveBeenCalled();
  });

  it("links quiet hours to the single family timezone setting without changing it", () => {
    vi.stubGlobal("requestAnimationFrame", () => 0);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    render(<Settings />);
    openSection("Benachrichtigungen");
    expect(screen.getByTestId("text-quiet-timezone").textContent).toContain("Berlin");
    fireEvent.click(screen.getByTestId("link-change-timezone"));
    expect(screen.getByTestId("text-active-section").textContent).toBe("App & Verbindungen");
    expect(screen.getByTestId("select-timezone")).toBeTruthy();
    expect(state.family.timezone).toBe("Europe/Berlin");
    expect(state.mutate).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("returns a Google Calendar authorization callback directly to its details", () => {
    window.history.replaceState({}, "", "/settings?googleCalendar=connected");
    render(<Settings />);
    expect(screen.getByTestId("text-active-section").textContent).toBe("App & Verbindungen");
    expect(screen.getByTestId("calendar-settings")).toBeTruthy();
    window.history.replaceState({}, "", "/settings");
  });

  it("does not expose parent settings to child members", () => {
    state.member.role = "child";
    render(<Settings />);
    expect(screen.getByText(i18n.t("settings.onlyParentsAccess"))).toBeTruthy();
    expect(screen.queryByTestId("button-factory-reset")).toBeNull();
    expect(screen.queryByTestId("button-delete-account")).toBeNull();
    expect(state.mutate).not.toHaveBeenCalled();
  });
});

describe("Compact settings details", () => {
  it("keeps independent detail rows reachable and their summaries visible", () => {
    render(
      <div>
        <SettingsDisclosure label="Teilnehmende" summary="1 von 2" testId="participants">
          <span>Participants detail</span>
        </SettingsDisclosure>
        <SettingsDisclosure label="Preise" summary="Weekly / Monthly" testId="prizes">
          <span>Prize detail</span>
        </SettingsDisclosure>
      </div>,
    );
    const participants = screen.getByTestId("button-toggle-participants");
    const prizes = screen.getByTestId("button-toggle-prizes");
    expect(participants.getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByTestId("text-summary-participants").textContent).toBe("1 von 2");
    fireEvent.click(participants);
    expect(screen.getByText("Participants detail")).toBeTruthy();
    expect(screen.queryByText("Prize detail")).toBeNull();
    fireEvent.click(prizes);
    expect(screen.getByText("Participants detail")).toBeTruthy();
    expect(screen.getByText("Prize detail")).toBeTruthy();
    fireEvent.click(participants);
    expect(screen.queryByText("Participants detail")).toBeNull();
    expect(screen.getByText("Prize detail")).toBeTruthy();
  });
});
