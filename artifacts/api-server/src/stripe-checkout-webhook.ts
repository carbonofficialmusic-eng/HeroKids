import express, { type Express, type Request, type RequestHandler } from "express";
import Stripe from "stripe";

// Keep the original endpoint working while accepting the path configured in Stripe.
export const STRIPE_WEBHOOK_PATHS = ["/api/stripe-webhook", "/api/stripe/webhook"];

export function registerStripeWebhookEndpoints(app: Express, handler: RequestHandler) {
  // This must run before the application's normal JSON parser.
  app.post(STRIPE_WEBHOOK_PATHS, express.raw({ type: "application/json" }), handler);
}

export function verifyStripeWebhookRequest(req: Request, stripe: Stripe, secret: string) {
  const signature = req.headers["stripe-signature"];
  if (typeof signature !== "string" || !Buffer.isBuffer(req.body)) {
    throw new Error("Missing Stripe signature or raw request body");
  }
  return stripe.webhooks.constructEvent(req.body, signature, secret);
}

const paidTiers = new Set(["family", "family_plus", "family_hero"]);

export async function getPaidCheckoutActivation(
  session: Pick<Stripe.Checkout.Session, "mode" | "payment_status" | "customer" | "subscription" | "metadata">,
  stripe: Stripe,
) {
  // A completed Checkout can still be unpaid for delayed payment methods.
  if (session.payment_status !== "paid") return null;
  const familyName = session.metadata?.familyName;
  const tier = session.metadata?.tier;
  const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
  if (!familyName || !tier || !paidTiers.has(tier) || !customerId) {
    throw new Error("Invalid paid Checkout metadata");
  }
  const isLifetime = session.metadata?.billingCycle === "lifetime";
  const subscriptionId = typeof session.subscription === "string"
    ? session.subscription : session.subscription?.id;
  if (isLifetime) {
    if (session.mode !== "payment") throw new Error("Invalid lifetime Checkout mode");
  } else {
    if (session.mode !== "subscription" || !subscriptionId) {
      throw new Error("Missing Checkout subscription");
    }
    // Re-deliveries must not restore an already expired/cancelled subscription.
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    const subscriptionCustomer = typeof subscription.customer === "string"
      ? subscription.customer : subscription.customer.id;
    if (subscriptionCustomer !== customerId) throw new Error("Checkout customer mismatch");
    if (!["active", "trialing"].includes(subscription.status)) return null;
  }
  return {
    familyName,
    tier: tier as "family" | "family_plus" | "family_hero",
    customerId,
    subscriptionId: isLifetime ? null : subscriptionId!,
    isLifetime,
  };
}
