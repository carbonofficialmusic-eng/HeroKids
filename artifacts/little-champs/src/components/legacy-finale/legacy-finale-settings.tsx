import { useEffect, useRef, useState } from "react";
import { useTextInputEvents } from "@/hooks/use-text-input-events";
import { useTranslation } from "react-i18next";
import { Crown, Gift, Info, Loader2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsGroup } from "@/components/settings/settings-layout";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  LEGACY_PRIZE_MAX,
  isExistingCompleteConflict,
  normalizePrize,
  useLegacyFinaleStatus,
  useUpdateLegacyFinale,
} from "@/hooks/useLegacyFinale";
import { LEGACY_WINNER_MEDAL_URL } from "./legacy-winner-medal";

export function LegacyFinaleSettings() {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const { data: status, isLoading, isError, refetch } = useLegacyFinaleStatus();
  const update = useUpdateLegacyFinale();
  const [enabled, setEnabled] = useState(false);
  const [prize, setPrize] = useState("");
  const prizeInputEvents = useTextInputEvents<HTMLTextAreaElement>(event => setPrize(event.currentTarget.value));
  const [conflict, setConflict] = useState<string[] | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (status && !initialized.current) {
      initialized.current = true;
      setEnabled(status.enabled);
      setPrize(status.prize ?? "");
    }
  }, [status]);

  const dirty = !!status && (enabled !== status.enabled || normalizePrize(prize) !== (status.prize ?? ""));
  const canManage = !!status?.canManage;

  const save = (confirmExisting?: boolean) => {
    update.mutate(
      { enabled, prize, confirmExisting },
      {
        onSuccess: (next) => {
          setConflict(null);
          setEnabled(next.enabled);
          setPrize(next.prize ?? "");
          toast({ title: t("legacyFinale.saved") });
        },
        onError: (err) => {
          if (isExistingCompleteConflict(err)) {
            setConflict(err.data?.completedMemberNames ?? []);
            return;
          }
          toast({ title: t("errors.somethingWrong"), description: t("legacyFinale.saveError"), variant: "destructive" });
        },
      },
    );
  };

  const winner = status?.winner;
  const wonDate = winner ? new Date(winner.wonAt).toLocaleDateString(i18n.language) : "";

  return (
    <SettingsGroup title={t("legacyFinale.sectionTitle")} description={t("legacyFinale.sectionDesc")} icon={Crown} testId="group-legacy-finale">
      <div className="px-4 py-3.5 space-y-4">
        {isLoading ? (
          <div className="space-y-2"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-full" /></div>
        ) : isError || !status ? (
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">{t("legacyFinale.loadError")}</span>
            <Button size="sm" variant="outline" onClick={() => refetch()} data-testid="button-legacy-retry">{t("legacyFinale.retry")}</Button>
          </div>
        ) : (
          <>
            {winner && (
              <div className="lc-finale-settings-winner" data-testid="card-legacy-settings-winner">
                <img src={LEGACY_WINNER_MEDAL_URL} alt="" className="h-12 w-auto shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold break-words">{t("legacyFinale.settingsWinner", { name: winner.displayName })}</div>
                  <small className="block">{t("legacyFinale.settingsWonAt", { date: wonDate })}</small>
                  {winner.prize?.trim() && (
                    <div className="mt-1 flex items-start gap-1.5 text-sm" style={{ color: "#F6CE73" }}>
                      <Gift className="h-4 w-4 mt-0.5 shrink-0" />
                      <span className="whitespace-pre-wrap break-words">{winner.prize}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <Label htmlFor="legacy-finale-switch" className="font-semibold">{t("legacyFinale.switchLabel")}</Label>
                <p className="text-sm text-muted-foreground">{t("legacyFinale.switchDesc")}</p>
              </div>
              <Switch
                id="legacy-finale-switch"
                checked={enabled}
                disabled={!canManage || update.isPending}
                onCheckedChange={(v) => { setEnabled(v); setConflict(null); }}
                data-testid="switch-legacy-finale"
              />
            </div>

            {enabled && (
              <div>
                <Label htmlFor="legacy-finale-prize">{t("legacyFinale.prizeLabel")}</Label>
                <textarea
                  id="legacy-finale-prize"
                  rows={2}
                  maxLength={LEGACY_PRIZE_MAX}
                  disabled={!canManage}
                  value={prize}
                  {...prizeInputEvents}
                  placeholder={t("legacyFinale.prizePlaceholder")}
                  className="mt-1.5 w-full rounded-md border border-input bg-background/60 px-3 py-2 text-sm resize-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-testid="input-legacy-finale-prize"
                />
                <div className="text-right text-xs text-muted-foreground">{prize.length}/{LEGACY_PRIZE_MAX}</div>
                {winner && <p className="text-xs text-muted-foreground">{t("legacyFinale.prizeAfterWin")}</p>}
              </div>
            )}

            {status.skinAccessLimited && (
              <p className="flex gap-2 text-sm text-muted-foreground" data-testid="text-legacy-skin-limited">
                <Info className="h-4 w-4 mt-0.5 shrink-0" />{t("legacyFinale.skinAccessLimited")}
              </p>
            )}

            {canManage ? (
              <div className="flex justify-end">
                <Button onClick={() => save()} disabled={!dirty || update.isPending} data-testid="button-save-legacy-finale">
                  {update.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {t("legacyFinale.save")}
                </Button>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">{t("legacyFinale.parentOnly")}</p>
            )}
          </>
        )}
      </div>

      <AlertDialog open={!!conflict} onOpenChange={(o) => { if (!o) setConflict(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("legacyFinale.existingTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("legacyFinale.existingComplete", { names: (conflict ?? []).join(", ") })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-legacy-conflict-cancel">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => save(true)} data-testid="button-legacy-conflict-confirm">{t("legacyFinale.confirmEnable")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsGroup>
  );
}
