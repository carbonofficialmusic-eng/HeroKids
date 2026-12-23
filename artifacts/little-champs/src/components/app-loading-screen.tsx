import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { APP_LOGO_URL } from "@/lib/brand-assets";

export const APP_LOADING_RECOVERY_MS = 10_000;

export function reloadWithCacheBust(): void {
  try {
    if ("caches" in window) {
      void caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).catch(() => {});
    }
  } catch {
    // Ignore restricted WebView storage access
  }
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("lc_reload", String(Date.now()));
    window.location.replace(url.href);
  } catch {
    window.location.reload();
  }
}

/** Match the HTML bootstrap so every startup stage shows the same loader.
 *  If loading stalls beyond APP_LOADING_RECOVERY_MS, show a retry button so
 *  users on flaky networks or stale iOS WebView caches are never trapped. */
export function AppLoadingScreen() {
  const { t } = useTranslation();
  const [stalled, setStalled] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setStalled(true), APP_LOADING_RECOVERY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      role="status"
      aria-label="Little Champs"
      data-testid="app-loading-screen"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        padding: 24,
        background: "#000",
        color: "#fff",
        textAlign: "center",
      }}
    >
      <img src={APP_LOGO_URL} width={96} height={96} className="lc-bootstrap-logo" alt="Little Champs" />
      {stalled && (
        <>
          <p
            data-testid="app-loading-stalled-message"
            style={{ maxWidth: 320, margin: 0, fontSize: 15, lineHeight: 1.5, color: "#d5dfec" }}
          >
            {t("common.loadingTakingLong", {
              defaultValue: "Das Laden dauert ungewöhnlich lange. Bitte versuche es erneut.",
            })}
          </p>
          <button
            type="button"
            data-testid="app-loading-retry-button"
            onClick={reloadWithCacheBust}
            style={{
              border: 0,
              borderRadius: 12,
              padding: "12px 24px",
              background: "#ffd264",
              color: "#342300",
              fontSize: 16,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {t("common.reload", { defaultValue: "Erneut laden" })}
          </button>
        </>
      )}
    </div>
  );
}
