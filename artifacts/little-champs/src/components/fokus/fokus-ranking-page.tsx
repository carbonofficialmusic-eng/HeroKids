import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { FamilyMember } from "@shared/schema";
import { hasFeature, type SubscriptionTier } from "@shared/tier-config";
import { Leaderboard } from "@/components/leaderboard";
import { FokusCareFrame, useFokusCare } from "./fokus-care-frame";

type Period = "week" | "month";

/** Care ranking: the existing Leaderboard (Fokus list variant), same tier-gated periods and prizes. */
export function FokusRankingPage() {
  const { t } = useTranslation();
  return (
    <FokusCareFrame testId="fokus-ranking-page" title={t("fokus.ranking")} subtitle={t("fokus.rankingIntro")}>
      <RankingBody />
    </FokusCareFrame>
  );
}

function RankingBody() {
  const { t } = useTranslation();
  const care = useFokusCare();
  const { data: family } = useQuery<{ subscriptionTier: string; weeklyPrize?: string | null; monthlyPrize?: string | null; showLeaderboard?: boolean }>({ queryKey: ["/api/families/current"] });
  const membersQuery = useQuery<FamilyMember[]>({ queryKey: ["/api/family-members"] });
  const [period, setPeriod] = useState<Period>("month");
  const periodsAllowed = hasFeature((family?.subscriptionTier as SubscriptionTier) || "free", "weeklyLeaderboard");
  const members = membersQuery.data ?? care.members;
  return (
    <section className="fk-card" aria-labelledby="fk-ranking-title" data-testid="fokus-ranking">
      <div className="fk-card-head">
        <h2 id="fk-ranking-title" className="sr-only">{t("fokus.ranking")}</h2>
        {periodsAllowed && (
          <div className="fk-chips" role="group" aria-label={t("fokus.rankingPeriod")}>
            {(["week", "month"] as const).map((p) => (
              <button key={p} type="button" className="fk-chip" aria-pressed={period === p} onClick={() => setPeriod(p)} data-testid={`tab-leaderboard-${p}`}>
                {t(p === "week" ? "dashboard.weekly" : "dashboard.monthly")}
              </button>
            ))}
          </div>
        )}
      </div>
      {family?.showLeaderboard === false && <p className="fk-muted mb-3" data-testid="text-ranking-hidden-for-members">{t("fokus.rankingHiddenForMembers")}</p>}
      {membersQuery.isLoading ? (
        <div className="space-y-2" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="fk-skeleton" />)}</div>
      ) : membersQuery.isError ? (
        <div className="fk-empty"><p>{t("fokus.loadError")}</p><button type="button" className="fk-btn" onClick={() => membersQuery.refetch()}>{t("fokus.retry")}</button></div>
      ) : (
        <Leaderboard members={members} period={period} weeklyPrize={family?.weeklyPrize} monthlyPrize={family?.monthlyPrize} />
      )}
    </section>
  );
}
