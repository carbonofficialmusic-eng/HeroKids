import { describe, expect, it } from "vitest";
import { buildStripeCheckoutParams } from "./stripe-checkout-params";

describe("Stripe Checkout dashboard-managed payment methods", () => {
  const input = {
    customerId: "cus_test",
    billingCycle: "monthly" as const,
    stripePriceId: "price_test",
    baseUrl: "https://example.test",
    familyName: "Checkout test family",
    tier: "family",
  };

  it.each(["monthly", "yearly", "lifetime"] as const)(
    "does not override enabled PayPal/card/wallet methods for %s", billingCycle => {
      const params = buildStripeCheckoutParams({ ...input, billingCycle });
      expect(params).not.toHaveProperty("payment_method_types");
      expect(params).not.toHaveProperty("excluded_payment_method_types");
      expect(params.mode).toBe(billingCycle === "lifetime" ? "payment" : "subscription");
      expect(params.metadata).toEqual({
        familyName: input.familyName, tier: "family", billingCycle,
      });
    },
  );

  it("preserves customer, Stripe price, and the verified payment return reference", () => {
    expect(buildStripeCheckoutParams(input)).toEqual({
      customer: "cus_test",
      mode: "subscription",
      line_items: [{ price: "price_test", quantity: 1 }],
      success_url: "https://example.test/?subscription=success&session_id={CHECKOUT_SESSION_ID}",
      cancel_url: "https://example.test/pricing?canceled=true",
      metadata: { familyName: input.familyName, tier: "family", billingCycle: "monthly" },
    });
  });

  it("returns both completed and cancelled onboarding payments to the dashboard", () => {
    const params = buildStripeCheckoutParams({ ...input, onboarding: true });
    expect(params.success_url).toBe("https://example.test/dashboard?subscription=success&session_id={CHECKOUT_SESSION_ID}");
    expect(params.cancel_url).toBe("https://example.test/dashboard?canceled=true");
  });
});
