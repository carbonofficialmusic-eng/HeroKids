// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TaskDialog } from "../components/task-dialog";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (_key: string, opts?: string | { defaultValue?: string }) =>
      typeof opts === "string" ? opts : opts?.defaultValue ?? _key,
    i18n: { language: "de" },
  }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

afterEach(() => {
  cleanup();
});

describe("TaskDialog appointment duration input", () => {
  it("allows saving an appointment task with common minute durations like 30 or 60", async () => {
    const onSubmit = vi.fn();
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <TaskDialog
          open={true}
          onOpenChange={vi.fn()}
          onSubmit={onSubmit}
          familyName="TestFamily"
          createdBy="parent-1"
          editingTask={{
            id: "task-1",
            familyName: "TestFamily",
            title: "Zahnarzt",
            description: "",
            icon: "🦷",
            points: 10,
            category: "other",
            recurrence: "none",
            recurrenceDays: null,
            requiresApproval: true,
            requiresPhoto: false,
            isSharedTask: false,
            sharedMemberIds: null,
            isShoppingList: false,
            dueDate: "2026-12-20",
            dueTime: "14:00",
            durationMinutes: null,
            dailyTarget: 1,
            createdBy: "parent-1",
            createdAt: new Date("2026-12-15T10:00:00Z"),
            calendarEventId: null,
            calendarSource: null,
            nextAvailableDate: null,
            maxCompletions: null,
            currentCompletions: 0,
          } as any}
        />
      </QueryClientProvider>,
    );

    const durationInput = screen.getByTestId("input-duration-minutes") as HTMLInputElement;
    expect(durationInput.getAttribute("min")).toBe("1");
    expect(durationInput.getAttribute("step")).toBe("1");

    for (const minutes of ["15", "30", "45", "60", "90", "120"]) {
      fireEvent.change(durationInput, { target: { value: minutes } });
      expect(durationInput.validity.stepMismatch).toBe(false);
      expect(durationInput.checkValidity()).toBe(true);
    }

    fireEvent.change(durationInput, { target: { value: "60" } });
    fireEvent.click(screen.getByTestId("button-submit-task"));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0][0].durationMinutes).toBe(60);
  });
});
