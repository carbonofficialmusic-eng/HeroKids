import { describe, expect, it, vi, afterEach } from "vitest";
import { isFcmToken } from "./fcm";
import { getActiveStoreSubscriptions, resolvePurchaseEligibility } from "./subscription-provider-policy";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("push routing", () => {
  it("keeps hexadecimal APNs tokens on APNs and sends Firebase tokens to FCM", () => {
    expect(isFcmToken("a1B2".repeat(16))).toBe(false);
    expect(isFcmToken("dQw4w9:APA91bH-x_y".repeat(5))).toBe(true);
  });
});

describe("one active subscription provider", () => {
  const none = { apple: false, google: false, stripe: false };

  it.each([
    ["apple", "google"], ["apple", "stripe"], ["google", "apple"],
    ["google", "stripe"], ["stripe", "apple"], ["stripe", "google"],
  ] as const)("blocks buying via another store while %s is active (%s)", (active, requested) => {
    expect(resolvePurchaseEligibility(requested, { ...none, [active]: true }).allowed).toBe(false);
  });

  it("allows tier changes inside the same store", () => {
    expect(resolvePurchaseEligibility("apple", { ...none, apple: true }).allowed).toBe(true);
    expect(resolvePurchaseEligibility("google", { ...none, google: true }).allowed).toBe(true);
  });

  it("reads the billing store from RevenueCat", async () => {
    vi.stubEnv("REVENUECAT_API_KEY", "test");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      subscriber: {
        entitlements: { family: { expires_date: "2999-01-01T00:00:00Z", product_identifier: "p" } },
        subscriptions: { p: { store: "play_store" } },
      },
    }))));
    await expect(getActiveStoreSubscriptions("x")).resolves.toEqual({ apple: false, google: true });
  });
});
