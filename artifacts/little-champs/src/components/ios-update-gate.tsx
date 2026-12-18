import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Capacitor } from "@capacitor/core";
import { Download, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isNativePlatform } from "@/lib/platform";
import { IOS_APP_STORE_URL, isVersionOlder } from "@/lib/ios-version-check";

interface UpdateFlags {
  min_ios_version?: string;
  ios_update_required?: boolean;
}

const DISMISS_STORAGE_KEY = "lc_ios_update_dismissed_version";

async function openAppStore() {
  try {
    const { Browser } = await import("@capacitor/browser");
    await Browser.open({ url: IOS_APP_STORE_URL });
  } catch {
    try {
      window.open(IOS_APP_STORE_URL, "_blank", "noopener,noreferrer");
    } catch {
      window.location.href = IOS_APP_STORE_URL;
    }
  }
}

export function IosUpdateGate({
  forceNativeForTest,
  installedVersionForTest,
}: {
  forceNativeForTest?: boolean;
  installedVersionForTest?: string | null;
} = {}) {
  const { t } = useTranslation();
  const isNativeIos =
    forceNativeForTest ??
    (isNativePlatform() && Capacitor.getPlatform() === "ios");

  const [installedVersion, setInstalledVersion] = useState<string | null>(
    installedVersionForTest ?? null,
  );
  const [dismissedForVersion, setDismissedForVersion] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(DISMISS_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!isNativeIos || installedVersionForTest !== undefined) return;
    let cancelled = false;
    import("@capacitor/app")
      .then(({ App }) => App.getInfo())
      .then((info) => {
        if (!cancelled && info?.version) {
          setInstalledVersion(info.version);
        }
      })
      .catch(() => {
        // Fail-open: never block the user if native App.getInfo() is unavailable.
      });
    return () => {
      cancelled = true;
    };
  }, [isNativeIos, installedVersionForTest]);

  const { data: flags } = useQuery<UpdateFlags>({
    queryKey: ["/api/feature-flags"],
    enabled: isNativeIos,
    staleTime: 60_000,
    retry: false,
  });

  if (!isNativeIos) return null;

  const minVersion = flags?.min_ios_version?.trim() ?? "";
  const required = flags?.ios_update_required === true;

  if (!minVersion || !isVersionOlder(installedVersion, minVersion)) {
    return null;
  }

  if (!required && dismissedForVersion === minVersion) {
    return null;
  }

  const handleDismiss = () => {
    if (required) return;
    setDismissedForVersion(minVersion);
    try {
      sessionStorage.setItem(DISMISS_STORAGE_KEY, minVersion);
    } catch {
      // Ignore storage errors in restricted webviews.
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-update-gate-title"
      data-testid="ios-update-gate"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-5"
      style={{
        paddingTop: "max(1.25rem, env(safe-area-inset-top))",
        paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
      }}
    >
      <div className="w-full max-w-sm rounded-3xl border border-cyan-400/35 bg-gradient-to-b from-[#162b46] to-[#0f1f36] p-6 text-center text-white shadow-2xl space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/15 border border-cyan-300/35 text-cyan-300">
          <Sparkles className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h2
            id="ios-update-gate-title"
            className="text-xl font-bold tracking-tight"
            style={{ fontFamily: "Fredoka, sans-serif" }}
          >
            {required
              ? t("appUpdate.requiredTitle", "App-Update erforderlich")
              : t("appUpdate.availableTitle", "Neue Version verfügbar")}
          </h2>
          <p className="text-sm leading-relaxed text-slate-200/90">
            {required
              ? t(
                  "appUpdate.requiredDescription",
                  "Bitte aktualisiere Little Champs im App Store, damit alles wieder reibungslos funktioniert.",
                )
              : t(
                  "appUpdate.availableDescription",
                  "Im App Store wartet eine neue Version von Little Champs mit Verbesserungen und Fehlerbehebungen.",
                )}
          </p>
          {installedVersion && (
            <p className="text-xs font-medium text-cyan-200/75" data-testid="ios-update-version-meta">
              v{installedVersion} → v{minVersion}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          <Button
            size="lg"
            onClick={openAppStore}
            data-testid="button-ios-update-store"
            className="w-full gap-2 rounded-xl bg-gradient-to-r from-[#1EC4E6] to-[#1192B5] text-slate-950 font-bold hover:opacity-95"
          >
            <Download className="h-4 w-4" />
            {t("appUpdate.updateButton", "Im App Store aktualisieren")}
          </Button>
          {!required && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
              data-testid="button-ios-update-later"
              className="w-full rounded-xl text-slate-300 hover:bg-white/10 hover:text-white"
            >
              {t("appUpdate.laterButton", "Später")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
