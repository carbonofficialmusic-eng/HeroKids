/** Supports structured native errors and older iOS builds with message-only errors. */
export function classifyAppleSignInError(error: { code?: string | number; message?: string } | null | undefined) {
  const code = String(error?.code ?? "");
  const message = error?.message ?? "";
  if (code === "SIGN_IN_CANCELLED" || code === "1001"
    || message.includes("SIGN_IN_CANCELLED")) return "cancelled";
  if (code.startsWith("APPLE_SIGN_IN_") || code.startsWith("SIGN_IN_")
    || message.includes("com.apple.AuthenticationServices.AuthorizationError")) return "native";
  return "other";
}
