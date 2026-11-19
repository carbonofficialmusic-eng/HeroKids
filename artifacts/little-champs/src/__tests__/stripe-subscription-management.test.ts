import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/queryClient";
import { openStripeSubscriptionManagement } from "@/lib/subscription-provider";

vi.mock("@/lib/queryClient", () => ({ apiRequest: vi.fn() }));

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

describe("Stripe subscription management navigation", () => {
  it("opens the existing Stripe customer portal instead of general settings", async () => {
    const location = { href: "/pricing" };
    vi.stubGlobal("window", { location });
    vi.mocked(apiRequest).mockResolvedValue({
      json: async () => ({ url: "https://billing.stripe.com/p/session/test_portal" }),
    } as Response);
    await openStripeSubscriptionManagement();
    expect(apiRequest).toHaveBeenCalledWith("POST", "/api/create-portal-session", {});
    expect(location.href).toBe("https://billing.stripe.com/p/session/test_portal");
    // Opening management must not send a cancel or purchase request.
    expect(apiRequest).toHaveBeenCalledTimes(1);
  });

  it("does not navigate when the portal returns no URL", async () => {
    const location = { href: "/pricing" };
    vi.stubGlobal("window", { location });
    vi.mocked(apiRequest).mockResolvedValue({ json: async () => ({}) } as Response);
    await expect(openStripeSubscriptionManagement()).rejects.toThrow();
    expect(location.href).toBe("/pricing");
  });

  it("surfaces server errors without navigating or silently canceling", async () => {
    const location = { href: "/pricing" };
    vi.stubGlobal("window", { location });
    vi.mocked(apiRequest).mockRejectedValue(new Error("Portal unavailable"));
    await expect(openStripeSubscriptionManagement()).rejects.toThrow("Portal unavailable");
    expect(location.href).toBe("/pricing");
  });
});
