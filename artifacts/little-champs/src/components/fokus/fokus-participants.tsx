import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { visibleTaskParticipants } from "@/lib/task-participants";
import { TaskParticipantToggle } from "@/components/task-participant-toggle";
import { DailyProgressBadge } from "@/components/daily-progress-badge";

type Participant = {
  memberId: string;
  displayName: string;
  status?: string | null;
  hasCompleted?: boolean;
  dailyProgress?: number;
};

/** Shared presentation for task assignments and reward participants. */
export function FokusParticipants({ members, currentMemberId, dailyTarget = 1 }: {
  members: Participant[];
  currentMemberId?: string;
  dailyTarget?: number;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  if (!members.length) return null;
  const unique = members.filter((member, index) => members.findIndex(other => other.memberId === member.memberId) === index);
  return (
    <div className="fk-participants" data-testid="fokus-participants">
      <div className="fk-participants-head">
        <span>{t("tasks.participants")}</span>
        <TaskParticipantToggle total={unique.length} expanded={expanded} onToggle={() => setExpanded(value => !value)} controls={id} />
      </div>
      <div id={id} className="fk-participants-list">
        {visibleTaskParticipants(unique, currentMemberId, expanded).map(member => dailyTarget > 1 ? (
          <DailyProgressBadge key={member.memberId} displayName={member.displayName} completed={member.dailyProgress ?? 0} total={dailyTarget} />
        ) : (
          <span key={member.memberId} className={`fk-participant fk-participant-${member.status || (member.hasCompleted ? "approved" : "open")}`}>
            {member.displayName}
            {member.status || member.hasCompleted ? ` · ${t(member.status === "pending" ? "tasks.memberStatusSubmitted" : member.status === "rejected" ? "tasks.memberStatusRejected" : member.status === "approved" || member.hasCompleted ? "tasks.memberStatusApproved" : "tasks.memberStatusOpen")}` : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
