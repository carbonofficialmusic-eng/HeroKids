import { useEffect, useState } from "react";
import { isNativePlatform } from "@/lib/platform";

export function isLandscapeStarterViewport(): boolean {
  if (typeof window === "undefined") return false;
  const orientationType = window.screen?.orientation?.type;
  if (typeof orientationType === "string") {
    if (orientationType.startsWith("landscape")) return true;
    if (orientationType.startsWith("portrait")) return false;
  }
  if (typeof window.matchMedia === "function") {
    return window.matchMedia("(orientation: landscape)").matches === true;
  }
  return false;
}

/**
 * Browser onboarding always scrolls artwork and selection together.
 * Native iOS keeps the starter screen fixed in portrait, and switches to the
 * scrollable flow only in landscape so the selection stays reachable on short screens.
 */
export function useScrollableStarterLayout(): boolean {
  const native = isNativePlatform();
  const [landscape, setLandscape] = useState(() => native && isLandscapeStarterViewport());

  useEffect(() => {
    if (!native) return;
    let settledTimer: ReturnType<typeof setTimeout> | undefined;
    const update = () => setLandscape(isLandscapeStarterViewport());
    const onOrientationChange = () => {
      update();
      // iOS can dispatch orientationchange before updating the viewport.
      clearTimeout(settledTimer);
      settledTimer = setTimeout(update, 150);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") onOrientationChange();
    };

    update();
    const mq = typeof window.matchMedia === "function"
      ? window.matchMedia("(orientation: landscape)")
      : null;
    mq?.addEventListener?.("change", update);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", onOrientationChange);
    window.screen?.orientation?.addEventListener?.("change", onOrientationChange);
    document.addEventListener("visibilitychange", onVisible);
    document.addEventListener("resume", onOrientationChange);
    return () => {
      clearTimeout(settledTimer);
      mq?.removeEventListener?.("change", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", onOrientationChange);
      window.screen?.orientation?.removeEventListener?.("change", onOrientationChange);
      document.removeEventListener("visibilitychange", onVisible);
      document.removeEventListener("resume", onOrientationChange);
    };
  }, [native]);

  return !native || landscape;
}
