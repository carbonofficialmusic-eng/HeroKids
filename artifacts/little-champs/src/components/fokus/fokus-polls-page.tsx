import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Redirect } from "wouter";
import { Plus } from "lucide-react";
import type { FamilyMember } from "@shared/schema";
import { useFokus } from "@/hooks/use-fokus";
import { useFamilyPolls, useFamilyPollMutations } from "@/hooks/use-family-polls";
import { useWebSocket } from "@/hooks/useWebSocket";
import { AppLoadingScreen } from "@/components/app-loading-screen";
import { FamilyPollsSection } from "@/components/family-polls-section";
import { FamilyPollDialog } from "@/components/family-poll-dialog";
import { FokusCareSidebar } from "./fokus-care-sidebar";

/** Existing poll functionality, kept inside Fokus instead of the game dashboard. */
export function FokusPollsPage() {
  const { t } = useTranslation();
  const { active, ready } = useFokus();
  const [creating, setCreating] = useState(false);
  const { data: member } = useQuery<FamilyMember>({ queryKey: ["/api/family-members/current"] });
  const { data: pending } = useQuery<{ count: number }>({
    queryKey: ["/api/tasks/pending-count"], enabled: active && !!member,
  });
  const polls = useFamilyPolls(active ? member : undefined);
  const { create } = useFamilyPollMutations();
  useWebSocket(active ? member?.familyName ?? null : null);

  if (!ready) return <AppLoadingScreen />;
  if (!active) return <Redirect to="/family-goals" />;
  if (!member) return <AppLoadingScreen />;

  return (
    <div className="fk-shell fk-polls-page" data-testid="fokus-polls-page">
      <FokusCareSidebar approvals={pending?.count ?? 0} memberName={member.displayName} memberColor={member.color} />
      <main className="fk-main">
        <header className="fk-head">
          <h1 className="fk-h1">{t("fokus.polls")}</h1>
          {member.role === "parent" && polls.hasAccess && (
            <button type="button" className="fk-btn fk-btn-primary" onClick={() => setCreating(true)} data-testid="button-fokus-create-poll">
              <Plus className="h-4 w-4" aria-hidden="true" /> {t("familyPolls.createPoll")}
            </button>
          )}
        </header>
        <div className="fk-card">
          <FamilyPollsSection
            key={member.id} member={member} polls={polls.polls} variant="overview" hideHeading
            isLoading={polls.isLoading} isError={polls.isError} onRetry={() => polls.refetch()}
          />
        </div>
      </main>
      <FamilyPollDialog
        key={member.id} open={creating} onOpenChange={setCreating} isSubmitting={create.isPending}
        onSubmit={(input) => create.mutate({ memberId: member.id, input }, { onSuccess: () => setCreating(false) })}
      />
    </div>
  );
}
