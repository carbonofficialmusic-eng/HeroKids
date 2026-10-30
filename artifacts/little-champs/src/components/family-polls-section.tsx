import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { BarChart3, ChevronRight, Vote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { FamilyMember } from "@shared/schema";
import type { FamilyPollView } from "@shared/family-polls";
import { FamilyPollCard } from "@/components/family-poll-card";
import { useFamilyPollMutations } from "@/hooks/use-family-polls";
import { usePollResultsNotice } from "@/hooks/use-poll-results-notice";
import { useDashboardPolls } from "@/hooks/use-dashboard-polls";
import { sortPolls } from "@/lib/family-polls";
import "./family-polls.css";

interface Props {
  member: Pick<FamilyMember, "id" | "role">;
  polls: FamilyPollView[];
  variant: "parent" | "kid" | "overview";
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  hideHeading?: boolean;
}

/** Dashboard results linger briefly; the overview keeps all results. */
export function FamilyPollsSection({ member, polls, variant, isLoading, isError, onRetry, hideHeading }: Props) {
  const { t } = useTranslation();
  const { vote, close, remove } = useFamilyPollMutations();
  const [pending, setPending] = useState<{ pollId: string; optionId: string } | null>(null);
  const isParent = member.role === "parent";
  const dashboardPolls = useDashboardPolls(member.id, polls, variant !== "overview" && !isLoading && !isError);
  const list = sortPolls(variant === "overview" ? polls : dashboardPolls);
  const closedCount = polls.length - polls.filter(p => !p.closedAt).length;
  const resultsNotice = usePollResultsNotice(member.id, polls, variant !== "overview");

  if (variant !== "overview" && !isLoading && !isError && polls.length === 0) return null;

  const memberId = member.id;
  const busyPoll = (id: string) =>
    (close.isPending && close.variables?.pollId === id) || (remove.isPending && remove.variables?.pollId === id);

  if (variant !== "overview" && !isLoading && !isError && list.length === 0 && closedCount > 0) {
    if (!resultsNotice.visible) return null;
    return (
      <section className={`lc-polls lc-polls-${variant}`} data-testid={`section-family-polls-${variant}`}>
        <Link
          href="/family-goals"
          className="lc-polls-results-link"
          onClick={() => {
            resultsNotice.markViewed();
            sessionStorage.setItem("dashboardScrollTarget", "section-family-goals");
          }}
          data-testid={`link-poll-results-${variant}`}
        >
          <span className="lc-polls-results-icon" aria-hidden="true"><BarChart3 className="h-4 w-4" /></span>
          <span>{t("familyPolls.showResults")}</span>
          <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
        </Link>
      </section>
    );
  }

  return (
    <section className={`lc-polls lc-polls-${variant}`} aria-labelledby={hideHeading ? undefined : `polls-heading-${variant}`} aria-label={hideHeading ? t("familyPolls.sectionTitle") : undefined} data-testid={`section-family-polls-${variant}`}>
      {!hideHeading && <div className="lc-polls-subhead">
        {variant !== "overview" && (
          <span className="lc-polls-subhead-icon" aria-hidden="true"><Vote className="h-4 w-4" /></span>
        )}
        <h3 id={`polls-heading-${variant}`}>{t("familyPolls.sectionTitle")}</h3>
        {variant !== "overview" && (
          <Button variant="ghost" size="sm" asChild className="lc-polls-all h-8 gap-1 px-2" data-testid={`link-all-polls-${variant}`}>
            <Link href="/family-goals" onClick={() => sessionStorage.setItem("dashboardScrollTarget", "section-family-goals")}>
              {closedCount > 0 ? t("familyPolls.allPollsWithClosed", { count: closedCount }) : t("familyPolls.allPolls")}
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        )}
      </div>}

      {isLoading ? (
        <div className="lc-polls-list"><Skeleton className="h-40 rounded-2xl" /></div>
      ) : isError ? (
        <div className="lc-poll-card lc-poll-state" data-testid={`error-family-polls-${variant}`}>
          <p>{t("familyPolls.loadError")}</p>
          {onRetry && <Button size="sm" variant="outline" onClick={onRetry} data-testid="button-retry-polls">{t("familyPolls.retry")}</Button>}
        </div>
      ) : list.length === 0 && variant !== "overview" ? null : list.length === 0 ? (
        <div className="lc-poll-card lc-poll-state" data-testid="empty-family-polls">
          <Vote className="h-6 w-6 opacity-60" aria-hidden="true" />
          <p>{isParent ? t("familyPolls.emptyParent") : t("familyPolls.emptyChild")}</p>
        </div>
      ) : (
        <div className="lc-polls-list">
          {list.map(poll => (
            <FamilyPollCard
              key={poll.id}
              poll={poll}
              isParent={isParent}
              busy={busyPoll(poll.id) || (vote.isPending && pending?.pollId === poll.id)}
              pendingOptionId={vote.isPending && pending?.pollId === poll.id ? pending.optionId : null}
              onVote={(optionId) => {
                setPending({ pollId: poll.id, optionId });
                vote.mutate({ memberId, pollId: poll.id, optionId }, { onSettled: () => setPending(null) });
              }}
              onClose={() => close.mutate({ memberId, pollId: poll.id })}
              onDelete={() => remove.mutate({ memberId, pollId: poll.id })}
            />
          ))}
        </div>
      )}
    </section>
  );
}
