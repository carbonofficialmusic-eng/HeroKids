import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff, ListChecks, Plus, ThumbsUp, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { FamilyPollInput } from "@shared/family-polls";
import { POLL_OPTIONS_MAX, POLL_OPTION_MAX, POLL_QUESTION_MAX, validatePollForm, type PollFormError } from "@/lib/family-polls";
import "./family-polls.css";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: FamilyPollInput) => void;
  isSubmitting?: boolean;
}

/** Mount with key={member.id} so pending form state is never shared across members. */
export function FamilyPollDialog({ open, onOpenChange, onSubmit, isSubmitting }: Props) {
  const { t } = useTranslation();
  const [question, setQuestion] = useState("");
  const [kind, setKind] = useState<"yes_no" | "custom">("yes_no");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [visibility, setVisibility] = useState<"immediate" | "after_close">("immediate");
  const [parents, setParents] = useState(true);
  const [error, setError] = useState<PollFormError>(null);

  const reset = () => { setQuestion(""); setKind("yes_no"); setOptions(["", ""]); setVisibility("immediate"); setParents(true); setError(null); };

  // Reset whenever the dialog closes, including programmatic close after success.
  useEffect(() => { if (!open) reset(); }, [open]);
  const guardedChange = (o: boolean) => { if (!o && isSubmitting) return; onOpenChange(o); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validatePollForm(question, kind, options);
    setError(err);
    if (err) return;
    onSubmit({
      question: question.trim(), kind, resultsVisibility: visibility, parentsParticipate: parents,
      ...(kind === "custom" ? { options: options.map(o => o.trim()) } : {}),
    });
  };

  const seg = (active: boolean) => `lc-poll-seg${active ? " is-active" : ""}`;

  return (
    <Dialog open={open} onOpenChange={guardedChange}>
      <DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto" data-testid="dialog-create-poll"
        onEscapeKeyDown={(e) => { if (isSubmitting) e.preventDefault(); }}
        onInteractOutside={(e) => { if (isSubmitting) e.preventDefault(); }}>
        <DialogHeader>
          <DialogTitle>{t("familyPolls.createTitle")}</DialogTitle>
          <DialogDescription>{t("familyPolls.createDesc")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate>
          <fieldset disabled={!!isSubmitting} className="space-y-5 min-w-0" data-testid="fieldset-create-poll">
          <div className="space-y-2">
            <Label htmlFor="poll-question">{t("familyPolls.question")}</Label>
            <Input id="poll-question" value={question} maxLength={POLL_QUESTION_MAX} placeholder={t("familyPolls.questionPlaceholder")}
              onChange={(e) => setQuestion(e.target.value)} aria-invalid={error === "question"} data-testid="input-poll-question" />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium mb-2">{t("familyPolls.answerType")}</legend>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={seg(kind === "yes_no")} aria-pressed={kind === "yes_no"} onClick={() => setKind("yes_no")} data-testid="button-poll-kind-yes-no">
                <ThumbsUp className="h-4 w-4" aria-hidden="true" />{t("familyPolls.kindYesNo")}
              </button>
              <button type="button" className={seg(kind === "custom")} aria-pressed={kind === "custom"} onClick={() => setKind("custom")} data-testid="button-poll-kind-custom">
                <ListChecks className="h-4 w-4" aria-hidden="true" />{t("familyPolls.kindCustom")}
              </button>
            </div>
          </fieldset>

          {kind === "custom" && (
            <div className="space-y-2">
              <Label>{t("familyPolls.answers")}</Label>
              {options.map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="lc-poll-mark" aria-hidden="true">{String.fromCharCode(65 + i)}</span>
                  <Input value={o} maxLength={POLL_OPTION_MAX} placeholder={t("familyPolls.answerPlaceholder", { n: i + 1 })}
                    aria-label={t("familyPolls.answerPlaceholder", { n: i + 1 })}
                    onChange={(e) => setOptions(prev => prev.map((p, j) => j === i ? e.target.value : p))} data-testid={`input-poll-option-${i}`} />
                  <Button type="button" variant="ghost" size="icon" disabled={options.length <= 2} aria-label={t("familyPolls.removeAnswer")}
                    onClick={() => setOptions(prev => prev.filter((_, j) => j !== i))} data-testid={`button-remove-poll-option-${i}`}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {options.length < POLL_OPTIONS_MAX && (
                <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => setOptions(prev => [...prev, ""])} data-testid="button-add-poll-option">
                  <Plus className="h-4 w-4" />{t("familyPolls.addAnswer")}
                </Button>
              )}
            </div>
          )}

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium mb-2">{t("familyPolls.visibility")}</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button type="button" className={seg(visibility === "immediate")} aria-pressed={visibility === "immediate"} onClick={() => setVisibility("immediate")} data-testid="button-poll-visibility-immediate">
                <Eye className="h-4 w-4" aria-hidden="true" />{t("familyPolls.visibilityImmediate")}
              </button>
              <button type="button" className={seg(visibility === "after_close")} aria-pressed={visibility === "after_close"} onClick={() => setVisibility("after_close")} data-testid="button-poll-visibility-after-close">
                <EyeOff className="h-4 w-4" aria-hidden="true" />{t("familyPolls.visibilityAfterClose")}
              </button>
            </div>
          </fieldset>

          <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
            <div>
              <Label htmlFor="poll-parents">{t("familyPolls.parentsParticipate")}</Label>
              <p className="text-xs text-muted-foreground mt-1">{t("familyPolls.parentsParticipateDesc")}</p>
            </div>
            <Switch id="poll-parents" checked={parents} onCheckedChange={setParents} data-testid="switch-poll-parents" />
          </div>

          <p className="text-xs text-muted-foreground">{t("familyPolls.lockedHint")}</p>
          {error && <p role="alert" className="text-sm font-medium text-destructive" data-testid="text-poll-form-error">{t(`familyPolls.formError.${error}`)}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => guardedChange(false)} data-testid="button-cancel-poll">{t("familyPolls.cancel")}</Button>
            <Button type="submit" disabled={isSubmitting} data-testid="button-submit-poll">
              {isSubmitting ? t("familyPolls.saving") : t("familyPolls.createPoll")}
            </Button>
          </DialogFooter>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
