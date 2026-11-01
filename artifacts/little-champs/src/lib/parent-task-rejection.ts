type MemberStatus = "pending" | "approved" | "rejected" | null | undefined;

interface Participant {
  memberId: string;
  displayName: string;
  status?: MemberStatus;
}

export function getParentTaskRejection({
  members,
  currentMemberId,
  currentMemberStatus,
  hasPendingApproval,
  isVisuallyApproved,
  canComplete,
}: {
  members?: Participant[];
  currentMemberId?: string;
  currentMemberStatus: MemberStatus;
  hasPendingApproval: boolean;
  isVisuallyApproved: boolean;
  canComplete: boolean;
}) {
  // Assignment rows represent the current round. Never inspect the historical
  // completions array to infer a new round's rejection state.
  const ownRow = members?.find(member => member.memberId === currentMemberId);
  const ownStatus = members?.length ? ownRow?.status : currentMemberStatus;
  const isOwnRejection = Boolean(currentMemberId && ownStatus === "rejected");
  const rejectedMembers = isVisuallyApproved
    ? []
    : members?.filter(member => member.status === "rejected") ?? [];
  const uniformlyRejected = Boolean(members?.length)
    && rejectedMembers.length === members!.length;
  const showRejectedCard = !hasPendingApproval && !isVisuallyApproved
    && (members?.length ? uniformlyRejected : isOwnRejection);

  return {
    rejectedMembers,
    showNotice: !isVisuallyApproved && (rejectedMembers.length > 0 || isOwnRejection),
    canRetry: !isVisuallyApproved && isOwnRejection && canComplete,
    taskVisualState: hasPendingApproval ? "submitted" as const
      : isVisuallyApproved ? "approved" as const
      : showRejectedCard ? "rejected" as const
      : "open" as const,
  };
}
