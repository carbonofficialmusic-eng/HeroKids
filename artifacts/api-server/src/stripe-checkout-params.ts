import type Stripe from "stripe";

interface CheckoutInput {
  customerId: string;
  billingCycle: "monthly" | "yearly" | "lifetime";
  stripePriceId: string;
  baseUrl: string;
  familyName: string;
  tier: string;
  onboarding?: boolean;
}

export function buildStripeCheckoutParams(input: CheckoutInput): Stripe.Checkout.SessionCreateParams {
  return {
    customer: input.customerId,
    mode: input.billingCycle === "lifetime" ? "payment" : "subscription",
    // Deliberately omit payment_method_types: Stripe uses the methods enabled
    // in the Dashboard (including PayPal) and filters by purchase eligibility.
    line_items: [{ price: input.stripePriceId, quantity: 1 }],
    success_url: `${input.baseUrl}/${input.onboarding ? "dashboard" : ""}?subscription=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.baseUrl}/${input.onboarding ? "dashboard" : "pricing"}?canceled=true`,
    metadata: {
      familyName: input.familyName,
      tier: input.tier,
      billingCycle: input.billingCycle,
    },
  };
}
