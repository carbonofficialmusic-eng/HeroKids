import { Capacitor } from "@capacitor/core";

/**
 * Returns true when the app runs as a native iOS/Android build (Capacitor).
 * Returns false in all browser/web contexts.
 *
 * Use this to hide Stripe payment UI that is not allowed in App Store builds.
 */
export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

/** True only inside the native iOS app. */
export function isNativeIos(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "ios";
}

/** True only inside the native Android app. */
export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}
