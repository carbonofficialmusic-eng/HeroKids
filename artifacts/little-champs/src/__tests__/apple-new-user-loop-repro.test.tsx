// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import App from "@/App";
import { queryClient } from "@/lib/queryClient";

afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.restoreAllMocks();
});

it("renders FamilySetup instead of looping AppLoadingScreen when a newly signed-in user has no family member yet", async () => {
  let memberCalls = 0;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
    if (url.includes("/api/auth/user")) {
      return new Response(
        JSON.stringify({ id: "new-apple-user", email: "new@privaterelay.appleid.com", firstName: "Max" }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("/api/family-members/current")) {
      memberCalls += 1;
      return new Response(JSON.stringify({ message: "Family member not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/api/families/settings")) {
      return new Response(JSON.stringify({ message: "Family member not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({}), { status: 200, headers: { "Content-Type": "application/json" } });
  });

  render(<App />);

  await waitFor(() => {
    expect(screen.queryByTestId("app-loading-screen")).toBeNull();
    expect(document.body.textContent).not.toBe("");
  });
  await new Promise((r) => setTimeout(r, 200));
  expect(memberCalls).toBeLessThanOrEqual(2);
});
