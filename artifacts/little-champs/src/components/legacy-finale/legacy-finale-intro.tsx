import { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useTranslation } from "react-i18next";
import { Trophy, Footprints, Loader2 } from "lucide-react";
import {
  LEGACY_PRIZE_MAX,
  isExistingCompleteConflict,
  useUpdateLegacyFinale,
} from "@/hooks/useLegacyFinale";
import "./legacy-finale.css";

interface Props {
  open: boolean;
  onLater: () => void;
  onDone: () => void;
}

export function LegacyFinaleIntro({ open, onLater, onDone }: Props) {
  const { t } = useTranslation();
  const [choice, setChoice] = useState<"with" | "without" | null>(null);
  const [prize, setPrize] = useState("");
  const [conflictNames, setConflictNames] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const update = useUpdateLegacyFinale();

  const save = (confirmExisting?: boolean) => {
    if (!choice) return;
    setError(null);
    update.mutate(
      { enabled: choice === "with", prize: choice === "with" ? prize : "", confirmExisting },
      {
        onSuccess: () => onDone(),
        onError: (err) => {
          if (isExistingCompleteConflict(err)) {
            setConflictNames(err.data?.completedMemberNames ?? []);
            return;
          }
          setError(t("legacyFinale.saveError"));
        },
      },
    );
  };

  const option = (value: "with" | "without", Icon: typeof Trophy) => (
    <button
      type="button"
      role="radio"
      aria-checked={choice === value}
      className="lc-finale-choice"
      onClick={() => { setChoice(value); setConflictNames(null); }}
      data-testid={`button-legacy-intro-${value}`}
    >
      <Icon className="h-6 w-6 shrink-0 mt-0.5" style={{ color: "#F6CE73" }} aria-hidden="true" />
      <span>
        <h3>{t(`legacyFinale.intro.${value}Title`)}</h3>
        <p>{t(`legacyFinale.intro.${value}Desc`)}</p>
      </span>
    </button>
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => { if (!o) onLater(); }}>
      <DialogPrimitive.Portal>
        <div data-legacy-finale="intro">
          <DialogPrimitive.Overlay className="lc-finale-overlay" />
          <div className="lc-finale-shell">
            <DialogPrimitive.Content
              className="lc-finale-card"
              data-testid="dialog-legacy-intro"
              onPointerDownOutside={(e) => e.preventDefault()}
              onInteractOutside={(e) => e.preventDefault()}
            >
              <div className="relative">
                <div className="lc-finale-kicker">{t("legacyFinale.winner.kicker")}</div>
                <DialogPrimitive.Title className="lc-finale-title" style={{ fontSize: "clamp(1.45rem, 6vw, 1.8rem)" }}>
                  {t("legacyFinale.intro.title")}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="lc-finale-body">
                  {t("legacyFinale.intro.body")}
                </DialogPrimitive.Description>

                <div role="radiogroup" aria-label={t("legacyFinale.intro.title")} className="mt-4 space-y-2.5">
                  {option("with", Trophy)}
                  {option("without", Footprints)}
                </div>

                {choice === "with" && (
                  <div className="mt-4 text-left">
                    <label htmlFor="legacy-intro-prize" className="text-sm font-bold" style={{ color: "#F6CE73" }}>
                      {t("legacyFinale.prizeLabel")}
                    </label>
                    <textarea
                      id="legacy-intro-prize"
                      className="lc-finale-textarea mt-1.5"
                      rows={2}
                      maxLength={LEGACY_PRIZE_MAX}
                      value={prize}
                      placeholder={t("legacyFinale.prizePlaceholder")}
                      onChange={(e) => setPrize(e.target.value)}
                      data-testid="input-legacy-intro-prize"
                    />
                    <div className="text-right text-xs" style={{ color: "#B9DDE8" }}>{prize.length}/{LEGACY_PRIZE_MAX}</div>
                  </div>
                )}

                {conflictNames && (
                  <div role="alert" className="lc-finale-error" style={{ background: "rgba(246,206,115,.1)", borderColor: "rgba(246,206,115,.5)", color: "#F7FBFF" }}>
                    {t("legacyFinale.existingComplete", { names: conflictNames.join(", ") })}
                  </div>
                )}
                {error && <div role="alert" className="lc-finale-error">{error}</div>}

                <p className="lc-finale-foot">{t("legacyFinale.intro.hint")}</p>

                <button
                  type="button"
                  className="lc-finale-cta"
                  disabled={!choice || update.isPending}
                  onClick={() => save(conflictNames ? true : undefined)}
                  data-testid="button-legacy-intro-save"
                >
                  {update.isPending ? <Loader2 className="mx-auto h-6 w-6 animate-spin" /> : conflictNames ? t("legacyFinale.confirmEnable") : t("legacyFinale.intro.save")}
                </button>
                <button type="button" className="lc-finale-ghost" onClick={onLater} data-testid="button-legacy-intro-later">
                  {t("legacyFinale.intro.later")}
                </button>
              </div>
            </DialogPrimitive.Content>
          </div>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
