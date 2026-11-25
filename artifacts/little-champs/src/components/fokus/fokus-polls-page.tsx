import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Redirect } from "wouter";
import { Plus } from "lucide-react";
import { useFokus } from "@/hooks/use-fokus";
import { useFamilyPolls, useFamilyPollMutations } from "@/hooks/use-family-polls";
import { AppLoadingScreen } from "@/components/app-loading-screen";
import { FamilyPollsSection } from "@/components/family-polls-section";
import { FamilyPollDialog } from "@/components/family-poll-dialog";
import { FokusCareFrame, useFokusCare } from "./fokus-care-frame";

/** Existing poll functionality inside the shared Fokus care frame (sidebar, bell, profile switch). */
export function FokusPollsPage() {
  const { t } = useTranslation();
  const { active, ready } = useFokus();
  const [creating, setCreating] = useState(false);
  if (!ready) return <AppLoadingScreen />;
  if (!active) return <Redirect to="/family-goals" />;
  return (
    <FokusCareFrame
      testId="fokus-polls-page"
      title={t("fokus.polls")}
      subtitle=""
    >
      <PollsBody creating={creating} setCreating={setCreating} />
    </FokusCareFrame>
  );
}

function CreatePollButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <button type="button" className="fk-btn fk-btn-primary" onClick={onClick} data-testid="button-fokus-create-poll">
      <Plus className="h-4 w-4" aria-hidden="true" /> {t("familyPolls.createPoll")}
    </button>
  );
}

function PollsBody({ creating, setCreating }: { creating: boolean; setCreating: (v: boolean) => void }) {
  const { member } = useFokusCare();
  const polls = useFamilyPolls(member);
  const { create } = useFamilyPollMutations();
  return (
    <>
      {member.role === "parent" && polls.hasAccess && (
        <div className="fk-actions"><CreatePollButton onClick={() => setCreating(true)} /></div>
      )}
      <div className="fk-card fk-polls-page">
        <FamilyPollsSection
          key={member.id} member={member} polls={polls.polls} variant="overview" hideHeading
          isLoading={polls.isLoading} isError={polls.isError} onRetry={() => polls.refetch()}
        />
      </div>
      {member.role === "parent" && polls.hasAccess && (
        <FamilyPollDialog
          key={member.id} open={creating} onOpenChange={setCreating} isSubmitting={create.isPending}
          onSubmit={(input) => create.mutate({ memberId: member.id, input }, { onSuccess: () => setCreating(false) })}
        />
      )}
    </>
  );
}
