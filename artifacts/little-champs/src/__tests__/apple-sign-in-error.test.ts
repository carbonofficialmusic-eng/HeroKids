import { describe, expect, it } from "vitest";
import { classifyAppleSignInError } from "@/lib/apple-sign-in-error";

describe("Apple sign-in errors", () => {
  it.each([
    { code: "SIGN_IN_CANCELLED" },
    { code: "1001" },
    { code: 1001 },
    { message: "SIGN_IN_CANCELLED" },
  ])("keeps deliberate cancellation silent: %j", error => {
    expect(classifyAppleSignInError(error)).toBe("cancelled");
  });

  it.each([
    { code: "APPLE_SIGN_IN_1000" },
    { code: "SIGN_IN_NOT_READY" },
    { code: "SIGN_IN_IN_PROGRESS" },
    { code: "SIGN_IN_NO_TOKEN" },
    { message: "Der Vorgang konnte nicht abgeschlossen werden. (com.apple.AuthenticationServices.AuthorizationError Fehler 1000.)" },
  ])("uses a translated message for native errors: %j", error => {
    expect(classifyAppleSignInError(error)).toBe("native");
  });

  it.each([null, undefined, {}, { message: "Account is disabled" }])(
    "does not mask server or network errors: %j", error => {
      expect(classifyAppleSignInError(error)).toBe("other");
    },
  );
});
