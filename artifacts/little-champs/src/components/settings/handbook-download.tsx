import { useTranslation } from "react-i18next";
import { BookOpen, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SettingsGroup, SettingsRow } from "./settings-layout";
import { isNativePlatform } from "@/lib/platform";
import { useToast } from "@/hooks/use-toast";

const languages = new Set(["de", "en", "es", "fr", "ja", "ko", "pt", "sv", "zh"]);

export function handbookLanguage(language: string): string {
  const base = language.toLowerCase().replace("_", "-").split("-")[0];
  return languages.has(base) ? base : "en";
}

export function HandbookDownload() {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const language = handbookLanguage(i18n.resolvedLanguage || i18n.language);
  const path = `${import.meta.env.BASE_URL}api/handbooks/${language}`;

  return (
    <SettingsGroup title={t("settings.handbook.title")} icon={BookOpen} testId="group-handbook">
      <SettingsRow
        testId="row-handbook-download"
        label={t("settings.handbook.title")}
        description={t("settings.handbook.description")}
        control={
          <Button variant="outline" asChild>
            <a
              href={`${path}/download`}
              download
              target="_blank"
              rel="noopener noreferrer"
              data-testid="link-handbook-download"
              onClick={async event => {
                if (!isNativePlatform()) return;
                event.preventDefault();
                try {
                  // Keep PDF handling out of WKWebView. Safari's PDF viewer provides
                  // Share / Save to Files, without a separate login or a large JS Blob.
                  const { Browser } = await import("@capacitor/browser");
                  await Browser.open({ url: new URL(path, window.location.origin).href });
                } catch {
                  toast({ title: t("common.error"), description: t("settings.handbook.error"), variant: "destructive" });
                }
              }}
            >
              <Download className="mr-2 h-4 w-4" aria-hidden="true" />
              {t("settings.handbook.download")}
            </a>
          </Button>
        }
      />
    </SettingsGroup>
  );
}
