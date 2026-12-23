import type Stripe from "stripe";

type BillingFamily = {
  familyName: string;
  billingCustomerId?: string | null;
  billingSubscriptionId?: string | null;
};

export type SubscriptionPurchaseProvider = "apple" | "google" | "stripe";

export type SubscriptionPurchaseEligibility =
  | { allowed: true }
  | {
      allowed: false;
      code: "ACTIVE_APPLE_SUBSCRIPTION" | "ACTIVE_GOOGLE_SUBSCRIPTION" | "ACTIVE_STRIPE_SUBSCRIPTION";
      message: string;
      action?: "manage_stripe";
    };

/** Active paid entitlements in RevenueCat, split by the store that bills them. */
export async function getActiveStoreSubscriptions(
  familyName: string,
): Promise<{ apple: boolean; google: boolean }> {
  const apiKey = process.env.REVENUECAT_API_KEY;
  if (!apiKey) throw new Error("RevenueCat verification is unavailable");

  const response = await fetch(
    `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(familyName)}`,
    { headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" } },
  );
  const result = { apple: false, google: false };
  if (response.status === 404) return result;
  if (!response.ok) throw new Error(`RevenueCat verification failed (${response.status})`);

  const data: any = await response.json();
  const subscriber = data?.subscriber ?? {};
  for (const id of ["family", "family_pro"]) {
    const entitlement = subscriber.entitlements?.[id];
    if (!entitlement) continue;
    const active = entitlement.expires_date === null ||
      (entitlement.expires_date !== undefined && new Date(entitlement.expires_date) > new Date());
    if (!active) continue;
    const productId = entitlement.product_identifier;
    const purchase = subscriber.subscriptions?.[productId]
      ?? subscriber.non_subscriptions?.[productId]?.[0];
    // Unknown and promotional grants keep the previous (Apple) handling.
    result[purchase?.store === "play_store" ? "google" : "apple"] = true;
  }
  return result;
}

export async function hasActiveStripeSubscription(
  family: BillingFamily,
  stripe: Stripe,
): Promise<boolean> {
  const activeStatuses = new Set(["active", "trialing", "past_due", "unpaid"]);

  if (family.billingSubscriptionId) {
    try {
      const subscription = await stripe.subscriptions.retrieve(family.billingSubscriptionId);
      if (activeStatuses.has(subscription.status)) return true;
    } catch (error: any) {
      if (error?.code === "resource_missing" && !family.billingCustomerId) {
        throw new Error("Stripe subscription linkage is inconsistent");
      }
      if (error?.code !== "resource_missing" && !family.billingCustomerId) throw error;
    }
  }

  if (!family.billingCustomerId) return false;
  const subscriptions = await stripe.subscriptions.list({
    customer: family.billingCustomerId,
    status: "all",
    limit: 100,
  });
  return subscriptions.data.some(subscription => activeStatuses.has(subscription.status));
}

export function resolvePurchaseEligibility(
  requestedProvider: SubscriptionPurchaseProvider,
  active: { apple: boolean; google?: boolean; stripe: boolean },
): SubscriptionPurchaseEligibility {
  if (active.apple && requestedProvider !== "apple") {
    return {
      allowed: false,
      code: "ACTIVE_APPLE_SUBSCRIPTION",
      message: "Dein Abonnement wird über den Apple App Store verwaltet. Tarifwechsel sind deshalb nur dort möglich. Kündige das Abonnement zunächst im App Store und warte, bis der bezahlte Zeitraum abgelaufen ist, bevor du ein neues Abonnement an anderer Stelle abschließt.",
    };
  }
  if (active.google && requestedProvider !== "google") {
    return {
      allowed: false,
      code: "ACTIVE_GOOGLE_SUBSCRIPTION",
      message: "Dein Abonnement wird über Google Play verwaltet. Tarifwechsel sind deshalb nur dort möglich. Kündige das Abonnement zunächst in Google Play und warte, bis der bezahlte Zeitraum abgelaufen ist, bevor du ein neues Abonnement an anderer Stelle abschließt.",
    };
  }
  if (active.stripe && requestedProvider !== "stripe") {
    return {
      allowed: false,
      code: "ACTIVE_STRIPE_SUBSCRIPTION",
      message: "Dein Abonnement wird über Stripe verwaltet. Tarifwechsel sind deshalb nur in der Web-App möglich. Kündige das Abonnement zunächst über Stripe und warte, bis der bezahlte Zeitraum abgelaufen ist, bevor du ein neues Abonnement in der App abschließt.",
    };
  }
  if (active.stripe && requestedProvider === "stripe") {
    return {
      allowed: false,
      code: "ACTIVE_STRIPE_SUBSCRIPTION",
      message: "Dein Abonnement wird bereits über Stripe verwaltet. Führe Upgrades, Downgrades oder Kündigungen über die Abo-Verwaltung durch, damit kein zweites Abonnement entsteht.",
      action: "manage_stripe",
    };
  }
  return { allowed: true };
}
