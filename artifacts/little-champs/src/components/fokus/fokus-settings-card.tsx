import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Leaf, Lock, Loader2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isNativePlatform } from "@/lib/platform";
import { FOKUS_TIER } from "@/hooks/use-fokus";

/**
 * Family-wide Fokus switch. Web only, Family Pro only, default off.
 * No optimistic writes: the switch reflects server state after success.
 */
export function FokusSettingsCard({ enabled, subscriptionTier, canManage }: { enabled: boolean; subscriptionTier?: string; canManage: boolean }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const isPro = subscriptionTier === FOKUS_TIER;

  const mutation = useMutation({
    mutationFn: async (fokusEnabled: boolean) => {
      await apiRequest("PATCH", "/api/families/settings", { fokusEnabled });
      return fokusEnabled;
    },
    onSuccess: async (value) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/families/settings"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/families/current"] }),
      ]);
      toast({ title: value ? t("fokus.enabledToast") : t("fokus.disabledToast") });
    },
    onError: () => {
      toast({ title: t("errors.somethingWrong"), description: t("fokus.error"), variant: "destructive" });
    },
  });

  if (isNativePlatform()) return null;

  // Turning off is always allowed; turning on requires exact Family Pro.
  const disabled = !canManage || mutation.isPending || (!enabled && !isPro);

  return (
    <section className="fk-settings-card" data-testid="card-fokus-setting" aria-labelledby="fokus-setting-title">
      <div className="fk-settings-icon"><Leaf className="h-5 w-5" aria-hidden="true" /></div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 id="fokus-setting-title" className="fk-settings-title">{t("fokus.settingTitle")}</h3>
          <span className="fk-pro-badge" data-testid="badge-fokus-pro">
            {!isPro && <Lock className="h-3 w-3" aria-hidden="true" />}
            {t("fokus.badge")}
          </span>
        </div>
        <p className="fk-settings-desc" id="fokus-setting-desc">{t("fokus.settingDesc")}</p>
        <p className="fk-settings-note">{t("fokus.settingWebNote")}</p>
        {!isPro && <p className="fk-settings-gate" data-testid="text-fokus-pro-only">{t("fokus.settingProOnly")}</p>}
        {mutation.isPending && (
          <p className="fk-settings-note flex items-center gap-1.5" role="status">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> {t("fokus.saving")}
          </p>
        )}
        {mutation.isError && <p className="fk-settings-error" role="alert">{t("fokus.error")}</p>}
      </div>
      <Switch
        checked={enabled}
        disabled={disabled}
        onCheckedChange={(checked) => mutation.mutate(checked)}
        aria-labelledby="fokus-setting-title"
        aria-describedby="fokus-setting-desc"
        data-testid="switch-fokus"
      />
    </section>
  );
}
