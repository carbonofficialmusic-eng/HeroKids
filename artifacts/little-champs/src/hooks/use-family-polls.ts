import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { hasFeature, type SubscriptionTier } from "@shared/tier-config";
import type { Family, FamilyMember } from "@shared/schema";
import type { FamilyPollInput, FamilyPollView } from "@shared/family-polls";
import { FAMILY_POLLS_PATH, POLL_REFETCH_MS, familyPollsKey, pollRequest } from "@/lib/family-polls";

type MemberLike = Pick<FamilyMember, "id" | "role"> | null | undefined;

/** Same gating as family goals: tier feature or active trial. */
export function useFamilyPollAccess(member: MemberLike) {
  const { data: family } = useQuery<Family>({ queryKey: ["/api/families/current"], enabled: !!member, staleTime: 5 * 60 * 1000 });
  const onTrial = !!(family?.trialEndsAt && new Date(family.trialEndsAt) > new Date());
  return !!family && (hasFeature((family.subscriptionTier as SubscriptionTier) || "free", "familyGoals") || onTrial);
}

export function useFamilyPolls(member: MemberLike) {
  const hasAccess = useFamilyPollAccess(member);
  const memberId = member?.id ?? null;
  const query = useQuery<FamilyPollView[]>({
    queryKey: familyPollsKey(memberId),
    enabled: !!memberId && hasAccess,
    queryFn: ({ queryKey }) => pollRequest<FamilyPollView[]>("GET", FAMILY_POLLS_PATH, String(queryKey[1])),
    staleTime: 15_000,
    refetchInterval: POLL_REFETCH_MS,
    refetchOnWindowFocus: true,
  });
  return { ...query, polls: memberId && hasAccess ? query.data ?? [] : [], hasAccess };
}

export const POLL_ERROR_CODES = ["member_changed", "family_subscription_required", "member_inactive", "parents_only", "children_only", "poll_closed", "invalid_option", "invalid_poll", "poll_not_found", "unauthorized"];

interface Bound { memberId: string }

export function useFamilyPollMutations() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const fail = (fallback: string) => (error: any) => {
    const code: string | undefined = error?.data?.code;
    if (code === "member_changed" || code === "member_inactive") queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
    toast({
      title: t("errors.error"),
      description: code && POLL_ERROR_CODES.includes(code) ? t(`familyPolls.errorCodes.${code}`) : t(fallback),
      variant: "destructive",
    });
  };
  const refresh = <V extends Bound>(_d: unknown, _e: unknown, v: V) =>
    queryClient.invalidateQueries({ queryKey: familyPollsKey(v.memberId) });

  const create = useMutation({
    mutationFn: ({ memberId, input }: Bound & { input: FamilyPollInput }) =>
      pollRequest<{ id: string }>("POST", FAMILY_POLLS_PATH, memberId, input),
    onError: fail("familyPolls.errorCreate"),
    onSettled: refresh,
  });
  const vote = useMutation({
    mutationFn: ({ memberId, pollId, optionId }: Bound & { pollId: string; optionId: string }) =>
      pollRequest<{ ok: true }>("POST", `${FAMILY_POLLS_PATH}/${encodeURIComponent(pollId)}/vote`, memberId, { optionId }),
    onError: fail("familyPolls.errorVote"),
    onSettled: refresh,
  });
  const close = useMutation({
    mutationFn: ({ memberId, pollId }: Bound & { pollId: string }) =>
      pollRequest<{ ok: true }>("POST", `${FAMILY_POLLS_PATH}/${encodeURIComponent(pollId)}/close`, memberId, {}),
    onError: fail("familyPolls.errorClose"),
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: ({ memberId, pollId }: Bound & { pollId: string }) =>
      pollRequest<{ ok: true }>("DELETE", `${FAMILY_POLLS_PATH}/${encodeURIComponent(pollId)}`, memberId),
    onError: fail("familyPolls.errorDelete"),
    onSettled: refresh,
  });
  return { create, vote, close, remove };
}
