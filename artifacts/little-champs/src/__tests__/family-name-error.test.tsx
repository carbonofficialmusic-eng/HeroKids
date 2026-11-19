// @vitest-environment jsdom
import "../i18n";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FamilySetup } from "../components/family-setup";

vi.mock("../components/avatar-selector", () => ({ AvatarSelector: () => null }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("visible family name conflict", () => {
  it("keeps the error beside the input, focuses it, and clears it when corrected", async () => {
    const scroll = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: scroll });
    const user = userEvent.setup();
    const client = new QueryClient();
    const onComplete = vi.fn();
    const props = { onComplete, onJoin: vi.fn(), initialFamilyName: "Existing family", initialDisplayName: "Test Parent" };
    const view = render(<QueryClientProvider client={client}><FamilySetup {...props} /></QueryClientProvider>);
    await user.click(screen.getByTestId("button-complete-setup"));
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    const conflict = new Error("Dieser Familienname ist bereits vergeben. Wähle einen anderen Namen oder tritt mit dem Familiencode bei.");
    view.rerender(<QueryClientProvider client={client}><FamilySetup {...props} familyNameError={conflict} /></QueryClientProvider>);
    const input = screen.getByTestId("input-family-name");
    const error = await screen.findByTestId("error-family-name");
    expect(error.textContent).toBe(conflict.message);
    expect(error.getAttribute("role")).toBe("alert");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toContain(error.id);
    expect(document.activeElement).toBe(input);
    expect(scroll).toHaveBeenCalledWith({ behavior: "smooth", block: "center" });
    expect(input.parentElement?.contains(error)).toBe(true);
    // Unrelated edits must not dismiss the family-name warning.
    await user.type(screen.getByTestId("input-display-name"), " A");
    expect(screen.getByTestId("error-family-name").textContent).toBe(conflict.message);
    await user.clear(input);
    await user.type(input, "New family");
    expect(screen.queryByTestId("error-family-name")).toBeNull();
    await user.click(screen.getByTestId("button-complete-setup"));
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(2));
    expect(onComplete.mock.calls[1][0].familyName).toBe("New family");
    client.clear();
  });
});
