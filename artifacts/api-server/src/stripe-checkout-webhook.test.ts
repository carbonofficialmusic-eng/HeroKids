import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import express from "express";
import type { Server } from "node:http";
import Stripe from "stripe";
import {
  getPaidCheckoutActivation,
  registerStripeWebhookEndpoints,
  STRIPE_WEBHOOK_PATHS,
  verifyStripeWebhookRequest,
} from "./stripe-checkout-webhook";

const stripe = new Stripe("sk_test_unit_test_only");
const secret = "whsec_unit_test_only";
const paid: Pick<Stripe.Checkout.Session, "id" | "mode" | "payment_status" | "customer" | "subscription" | "metadata"> = {
  id: "cs_test_paid",
  mode: "subscription",
  payment_status: "paid",
  customer: "cus_test_family",
  subscription: "sub_test_active",
  metadata: { familyName: "Test family", tier: "family", billingCycle: "monthly" },
};

describe("Stripe webhook route compatibility and signatures", () => {
  let server: Server;
  let base: string;
  const accepted = vi.fn();

  beforeAll(async () => {
    const app = express();
    registerStripeWebhookEndpoints(app, (req, res) => {
      try {
        const event = verifyStripeWebhookRequest(req, stripe, secret);
        accepted(event.id);
        res.json({ received: true });
      } catch {
        res.status(400).send("Invalid webhook signature");
      }
    });
    app.use(express.json());
    server = await new Promise<Server>(resolve => {
      const listening = app.listen(0, "127.0.0.1", () => resolve(listening));
    });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing test port");
    base = `http://127.0.0.1:${address.port}`;
  });
  afterAll(() => new Promise<void>((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  }));

  it.each(STRIPE_WEBHOOK_PATHS)("accepts an actual signed raw event at %s", async path => {
    // Whitespace is intentional: parsing/re-serializing JSON invalidates the signature.
    const payload = '{ "id": "evt_test_paid", "type": "checkout.session.completed", "data": {"object": {}} }';
    const signature = stripe.webhooks.generateTestHeaderString({ payload, secret });
    const response = await fetch(`${base}${path}`, {
      method: "POST", headers: { "content-type": "application/json", "stripe-signature": signature }, body: payload,
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ received: true });
  });

  it.each(STRIPE_WEBHOOK_PATHS)("rejects unsigned or tampered deliveries at %s", async path => {
    const before = accepted.mock.calls.length;
    for (const signature of [undefined, stripe.webhooks.generateTestHeaderString({ payload: "different", secret })]) {
      const response = await fetch(`${base}${path}`, {
        method: "POST",
        headers: { "content-type": "application/json", ...(signature ? { "stripe-signature": signature } : {}) },
        body: '{"id":"evt_tampered"}',
      });
      expect(response.status).toBe(400);
    }
    expect(accepted.mock.calls.length).toBe(before);
  });
});

describe("paid Checkout activation guard", () => {
  function client(status = "active", customer = "cus_test_family") {
    const retrieve = vi.fn().mockResolvedValue({ status, customer });
    return { stripe: { subscriptions: { retrieve } } as unknown as Stripe, retrieve };
  }

  it("resolves an active paid subscription for the matching customer", async () => {
    const mock = client();
    expect(await getPaidCheckoutActivation(paid, mock.stripe)).toEqual({
      familyName: "Test family", tier: "family", customerId: "cus_test_family",
      subscriptionId: "sub_test_active", isLifetime: false,
    });
    expect(mock.retrieve).toHaveBeenCalledWith("sub_test_active");
  });
  it("ignores an unpaid completed session without consulting subscriptions", async () => {
    const mock = client();
    expect(await getPaidCheckoutActivation({ ...paid, payment_status: "unpaid" }, mock.stripe)).toBeNull();
    expect(mock.retrieve).not.toHaveBeenCalled();
  });
  it.each(["canceled", "incomplete", "past_due", "unpaid"])("does not reactivate a replayed %s subscription", async status => {
    expect(await getPaidCheckoutActivation(paid, client(status).stripe)).toBeNull();
  });
  it("rechecks status on every duplicate delivery", async () => {
    const mock = client();
    expect(await getPaidCheckoutActivation(paid, mock.stripe)).not.toBeNull();
    mock.retrieve.mockResolvedValueOnce({ status: "canceled", customer: "cus_test_family" });
    expect(await getPaidCheckoutActivation(paid, mock.stripe)).toBeNull();
  });
  it("rejects a subscription belonging to another customer", async () => {
    await expect(getPaidCheckoutActivation(paid, client("active", "cus_other").stripe)).rejects.toThrow("customer mismatch");
  });
  it("rejects unsupported tier metadata", async () => {
    await expect(getPaidCheckoutActivation({
      ...paid, metadata: { ...paid.metadata, tier: "free" },
    }, client().stripe)).rejects.toThrow("metadata");
  });
  it("leaves paid lifetime purchases supported", async () => {
    const mock = client();
    expect(await getPaidCheckoutActivation({
      ...paid, mode: "payment", subscription: null,
      metadata: { ...paid.metadata, billingCycle: "lifetime" },
    }, mock.stripe)).toMatchObject({ isLifetime: true, subscriptionId: null });
    expect(mock.retrieve).not.toHaveBeenCalled();
  });
});
