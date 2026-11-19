import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isNativePlatform } from "@/lib/platform";
import { assertSubscriptionPurchaseAllowed, openStripeSubscriptionManagement } from "@/lib/subscription-provider";
import { apiRequest } from "@/lib/queryClient";
import { initRevenueCat, getRCProducts, purchaseRCStoreProduct, getEntitlementTier } from "@/lib/revenuecat";
import { recordPaidSince } from "@/hooks/useAppReview";

export type BillingCycle = "monthly" | "yearly";

const PRODUCT_IDS: Record<BillingCycle, string> = {
  monthly: "com.herokids.family.monthly",
  yearly: "com.herokids.family.yearly",
};
const FALLBACK_PRICE: Record<BillingCycle, string> = { monthly: "€3,99", yearly: "€29,99" };

interface Options {
  active: boolean;
  familyName?: string;
  /** Called after a trial started or a native purchase finished. Not called for web redirects. */
  onCompleted?: () => void;
  /** Called right before leaving the app for Stripe checkout. */
  beforeRedirect?: () => void;
}

/**
 * Shared Family purchase/trial actions (first-open paywall + onboarding wizard).
 * Keeps the existing purchase protections (assertSubscriptionPurchaseAllowed,
 * manage_stripe routing) and trial semantics (server decides; already_active is OK).
 */
export function useFamilyPackagePurchase({ active, familyName, onCompleted, beforeRedirect }: Options) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("yearly");
  const [processing, setProcessing] = useState(false);
  const [rcProducts, setRcProducts] = useState<Record<string, any> | null>(null);
  const [rcLoading, setRcLoading] = useState(false);
  const inFlight = useRef(false);
  // Operation scope: results from a previous family or after unmount are dropped.
  const scopeRef = useRef<{ family: string | undefined; mounted: boolean }>({ family: familyName, mounted: true });
  scopeRef.current.family = familyName;
  useEffect(() => {
    scopeRef.current.mounted = true;
    return () => { scopeRef.current.mounted = false; };
  }, []);
  const live = (family: string | undefined) => scopeRef.current.mounted && scopeRef.current.family === family;
  useEffect(() => { setRcProducts(null); }, [familyName]);
  const completedRef = useRef(onCompleted);
  completedRef.current = onCompleted;
  const redirectRef = useRef(beforeRedirect);
  redirectRef.current = beforeRedirect;

  useEffect(() => {
    if (!active || !isNativePlatform() || !familyName) return;
    let cancelled = false;
    (async () => {
      setRcLoading(true);
      const safetyTimer = setTimeout(() => { if (!cancelled) setRcLoading(false); }, 8000);
      try {
        await initRevenueCat(familyName);
        let result: Record<string, any> | null = null;
        let done = false;
        getRCProducts().then(
          (r) => { result = r; done = true; },
          (err) => { done = true; console.error("[RevenueCat] getProducts failed:", err); },
        );
        for (let i = 0; i < 30 && !done && !cancelled; i++) {
          await new Promise((r) => setTimeout(r, 500));
        }
        if (!cancelled && done) setRcProducts(result);
      } catch (err) {
        console.error("[RevenueCat] Failed to load products:", err);
      } finally {
        clearTimeout(safetyTimer);
        if (!cancelled) setRcLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [active, familyName]);

  const rcPrice = rcProducts?.[PRODUCT_IDS[billingCycle]]?.priceString as string | undefined;
  const displayPrice = isNativePlatform() ? (rcPrice ?? FALLBACK_PRICE[billingCycle]) : FALLBACK_PRICE[billingCycle];

  const startTrial = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    const scope = familyName;
    setProcessing(true);
    try {
      const response = await apiRequest("POST", "/api/families/start-trial");
      const result = await response.json();
      if (!result.trialActivated && result.reason !== "already_active") throw new Error(t("trial.alreadyUsed"));
      await qc.refetchQueries({ queryKey: ["/api/families/current"] });
      await qc.invalidateQueries({ queryKey: ["/api/families/settings"] });
      await qc.invalidateQueries({ queryKey: ["/api/family-members"] });
      if (!live(scope)) return;
      if (result.trialActivated) toast({ title: t("trial.modalTitle"), description: t("trial.modalNoCreditCard") });
      completedRef.current?.();
    } catch (err: any) {
      if (!live(scope)) return;
      toast({ title: t("errors.somethingWrong"), description: err?.message || t("auth.tryAgainLater"), variant: "destructive" });
    } finally {
      inFlight.current = false;
      if (scopeRef.current.mounted) setProcessing(false);
    }
  };

  const upgrade = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    const scope = familyName;
    setProcessing(true);
    try {
      if (isNativePlatform()) {
        await assertSubscriptionPurchaseAllowed("apple");
        const productId = PRODUCT_IDS[billingCycle];
        let product = rcProducts?.[productId];
        if (!product && familyName) {
          try {
            await initRevenueCat(familyName);
            const reloaded = await getRCProducts();
            if (reloaded && live(scope)) { setRcProducts(reloaded); product = reloaded[productId]; }
          } catch (_) {}
        }
        if (!product) {
          toast({ title: t("pricing.toastCheckoutError"), description: t("pricing.toastCheckoutFailed"), variant: "destructive" });
          return;
        }
        const customerInfo = await purchaseRCStoreProduct(product);
        const grantedTier = getEntitlementTier(customerInfo);
        await apiRequest("POST", "/api/revenuecat-sync", { entitlementId: "family" });
        await qc.refetchQueries({ queryKey: ["/api/families/current"] });
        recordPaidSince();
        if (!live(scope)) return;
        toast({
          title: t("pricing.toastCheckoutError").replace("Fehler", "Erfolg").replace("Error", "Success"),
          description: `Family ${grantedTier ? "aktiviert" : "abonniert"}!`,
        });
        completedRef.current?.();
      } else {
        const res = await apiRequest("POST", "/api/create-checkout-session", { tier: "family", billingCycle, onboarding: true });
        const data = await res.json();
        if (!data.url) throw new Error("No checkout URL");
        if (!live(scope)) return;
        redirectRef.current?.();
        window.location.href = data.url;
      }
    } catch (err: any) {
      if (!live(scope)) return;
      if (err?.code === "1" || err?.message?.includes("cancel")) {
        // user cancelled
      } else if (err?.data?.action === "manage_stripe") {
        try { await openStripeSubscriptionManagement(); } catch (portalError: any) {
          toast({ title: t("pricing.toastCheckoutError"), description: portalError?.message || t("pricing.toastCheckoutFailed"), variant: "destructive" });
        }
      } else {
        toast({ title: t("pricing.toastCheckoutError"), description: err?.message || t("pricing.toastCheckoutFailed"), variant: "destructive" });
      }
    } finally {
      inFlight.current = false;
      if (scopeRef.current.mounted) setProcessing(false);
    }
  };

  return { billingCycle, setBillingCycle, displayPrice, processing, rcLoading, startTrial, upgrade };
}
