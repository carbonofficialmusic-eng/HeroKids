import { describe, expect, it } from "vitest";
import { dashboardRedirectTarget } from "@/lib/checkout-return";

describe("Stripe checkout return through the root redirect", () => {
  it("preserves the payment reference on the parent dashboard redirect", () => {
    expect(dashboardRedirectTarget("parent", "?subscription=success&session_id=cs_test_paid"))
      .toBe("/dashboard?subscription=success&session_id=cs_test_paid");
  });
  it("encodes the reference rather than interpreting it as navigation", () => {
    const target = dashboardRedirectTarget("parent", "?subscription=success&session_id=cs_test%26extra%3D1");
    expect(new URL(target, "https://example.test").searchParams.get("session_id")).toBe("cs_test&extra=1");
    expect(new URL(target, "https://example.test").searchParams.has("extra")).toBe(false);
  });
  it.each(["", "?subscription=success", "?subscription=canceled&session_id=cs_test", "?unrelated=value"])(
    "keeps ordinary parent navigation unchanged for %s", search => {
      expect(dashboardRedirectTarget("parent", search)).toBe("/dashboard");
    },
  );
  it("does not send a child to the billing verification page", () => {
    expect(dashboardRedirectTarget("child", "?subscription=success&session_id=cs_test")).toBe("/kid-dashboard");
  });
});
