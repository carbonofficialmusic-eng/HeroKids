/** Preserve Stripe's return reference until the dashboard verifies it. */
export function dashboardRedirectTarget(role: "parent" | "child", search: string) {
  const path = role === "parent" ? "/dashboard" : "/kid-dashboard";
  const params = new URLSearchParams(search);
  const sessionId = params.get("session_id");
  if (role !== "parent" || params.get("subscription") !== "success" || !sessionId) return path;
  const checkout = new URLSearchParams({ subscription: "success", session_id: sessionId });
  return `${path}?${checkout.toString()}`;
}
