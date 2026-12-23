import { useEffect } from "react";
import { useLocation } from "wouter";
import { isNativeAndroid } from "@/lib/platform";

const OPEN_LAYERS =
  '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [role="menu"][data-state="open"], [role="listbox"][data-state="open"]';

/** Android hardware back button and https App Links. No-op elsewhere. */
export function useAndroidNavigation(): void {
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isNativeAndroid()) return;
    const handles: Array<{ remove: () => void }> = [];
    let disposed = false;

    (async () => {
      const { App } = await import("@capacitor/app");
      const added = [
        await App.addListener("backButton", ({ canGoBack }) => {
          if (document.querySelector(OPEN_LAYERS)) {
            // Radix layers close on Escape; non-dismissible dialogs stay open.
            (document.activeElement ?? document.body).dispatchEvent(
              new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
            );
          } else if (canGoBack) {
            window.history.back();
          } else {
            void App.exitApp();
          }
        }),
        await App.addListener("appUrlOpen", ({ url }) => {
          if (!url.startsWith("https://littlechamps.net/")) return;
          const target = new URL(url);
          setLocation(target.pathname + target.search);
        }),
      ];
      if (disposed) added.forEach((handle) => handle.remove());
      else handles.push(...added);
    })().catch((error) => console.warn("[Android] navigation setup failed:", error));

    return () => {
      disposed = true;
      handles.forEach((handle) => handle.remove());
    };
  }, [setLocation]);
}
