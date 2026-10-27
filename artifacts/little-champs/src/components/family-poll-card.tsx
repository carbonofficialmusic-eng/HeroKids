import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, CircleDot, EyeOff, Lock, Trash2, Users, Vote } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { FamilyPollView } from "@shared/family-polls";
import { pollOutcome } from "@/lib/family-polls";

export interface FamilyPollCardProps {
  poll: FamilyPollView;
  isParent: boolean;
  pendingOptionId?: string | null;
  busy?: boolean;
  onVote: (optionId: string) => void;
  onClose: () => void;
  onDelete: () => void;
}

export function usePollOptionLabel() {
  const { t } = useTranslation();
  return (poll: Pick<FamilyPollView, "kind">, option: { id: string; label: string }) =>
    poll.kind === "yes_no" && (option.id === "yes" || option.id === "no") ? t(`familyPolls.${option.id}`) : option.label;
}

export function FamilyPollCard({ poll, isParent, pendingOptionId, busy, onVote, onClose, onDelete }: FamilyPollCardProps) {
  const { t } = useTranslation();
  const label = usePollOptionLabel();
  const [confirm, setConfirm] = useState<null | "close" | "delete">(null);
  const closed = !!poll.closedAt;
  const results = poll.results;
  const outcome = pollOutcome(poll);
  const winners = outcome.state === "winner" || outcome.state === "tie" ? outcome.optionIds : [];
  const canVote = !closed && poll.canVote;
  const ownOption = poll.options.find(o => o.id === poll.ownOptionId);
  const nameOf = (id: string) => { const o = poll.options.find(x => x.id === id); return o ? label(poll, o) : ""; };

  let status: string;
  if (ownOption) status = t(closed ? "familyPolls.yourFinalVote" : "familyPolls.yourVote", { option: label(poll, ownOption) });
  else if (poll.canVote && !closed) status = t("familyPolls.notVotedYet");
  else if (isParent && !poll.parentsParticipate) status = t("familyPolls.parentsNotVoting");
  else if (closed) status = t("familyPolls.didNotVote");
  else status = t("familyPolls.cannotVote");

  return (
    <article className={`lc-poll-card${closed ? " is-closed" : ""}`} data-testid={`card-poll-${poll.id}`} aria-label={poll.question}>
      <svg className="lc-poll-outline" aria-hidden="true" focusable="false">
        <rect className="lc-poll-outline-black" x="1.5" y="1.5" rx="16" />
        <rect className="lc-poll-outline-orange" x="1.5" y="1.5" rx="16" />
      </svg>
      <header className="lc-poll-head">
        <span className="lc-poll-icon" aria-hidden="true"><Vote className="h-5 w-5" /></span>
        <span className="lc-poll-chip" data-state={closed ? "closed" : "open"} data-testid={`status-poll-${poll.id}`}>
          {closed ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : <CircleDot className="h-3.5 w-3.5" aria-hidden="true" />}
          {closed ? t("familyPolls.closed") : t("familyPolls.open")}
        </span>
        {isParent && (
          <div className="lc-poll-admin">
            {!closed && (
              <Button variant="ghost" size="sm" className="h-8 gap-1 px-2" disabled={busy} onClick={() => setConfirm("close")} data-testid={`button-close-poll-${poll.id}`}>
                <Lock className="h-3.5 w-3.5" />{t("familyPolls.close")}
              </Button>
            )}
            <Button variant="ghost" size="icon" className="h-8 w-8" disabled={busy} onClick={() => setConfirm("delete")} aria-label={t("familyPolls.delete")} data-testid={`button-delete-poll-${poll.id}`}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}
      </header>

      <h3 className="lc-poll-question" data-testid={`text-poll-question-${poll.id}`}>{poll.question}</h3>

      <div className="lc-poll-options" role="group" aria-label={t("familyPolls.answers")}>
        {poll.options.map((o, i) => {
          const mine = poll.ownOptionId === o.id;
          const count = results ? results.counts[o.id] ?? 0 : null;
          const share = results && results.totalVotes > 0 && count !== null ? count / results.totalVotes : 0;
          const leading = closed && winners.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              className="lc-poll-option"
              data-mine={mine || undefined}
              data-leading={leading || undefined}
              aria-pressed={mine}
              disabled={!canVote || busy || mine}
              onClick={() => onVote(o.id)}
              data-testid={`button-vote-${poll.id}-${o.id}`}
            >
              {results && <span className="lc-poll-bar" style={{ transform: `scaleX(${share})` }} aria-hidden="true" />}
              <span className="lc-poll-mark" aria-hidden="true">
                {mine ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : String.fromCharCode(65 + i)}
              </span>
              <span className="lc-poll-label">{label(poll, o)}</span>
              {pendingOptionId === o.id && <span className="lc-poll-saving">{t("familyPolls.saving")}</span>}
              {mine && <span className="sr-only">{t("familyPolls.yourChoice")}</span>}
              {count !== null && (
                <span className="lc-poll-count" data-testid={`text-poll-count-${poll.id}-${o.id}`}>
                  {t("familyPolls.votes", { count })}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {closed && (
        <p className="lc-poll-outcome" data-testid={`text-poll-outcome-${poll.id}`}>
          {outcome.state === "none" && t("familyPolls.noVotes")}
          {outcome.state === "tie" && t("familyPolls.tie", { options: outcome.optionIds.map(nameOf).join(" · ") })}
          {outcome.state === "winner" && t("familyPolls.winner", { option: nameOf(outcome.optionIds[0]) })}
        </p>
      )}

      <footer className="lc-poll-foot">
        <span data-testid={`text-poll-own-status-${poll.id}`}>{status}</span>
        <span className="lc-poll-meta">
          {!results ? (
            <span className="inline-flex items-center gap-1" data-testid={`text-poll-hidden-${poll.id}`}>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />{t("familyPolls.resultsHidden")}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {t("familyPolls.turnout", { votes: results.totalVotes, eligible: poll.eligibleCount })}
            </span>
          )}
        </span>
      </footer>

      <AlertDialog open={confirm !== null} onOpenChange={(o) => { if (!o) setConfirm(null); }}>
        <AlertDialogContent data-testid="dialog-confirm-poll">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm === "close" ? t("familyPolls.closeTitle") : t("familyPolls.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{confirm === "close" ? t("familyPolls.closeDesc") : t("familyPolls.deleteDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-poll-action">{t("familyPolls.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-confirm-poll-action"
              className={confirm === "delete" ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : undefined}
              onClick={() => { if (confirm === "close") onClose(); else onDelete(); setConfirm(null); }}
            >
              {confirm === "close" ? t("familyPolls.close") : t("familyPolls.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}
