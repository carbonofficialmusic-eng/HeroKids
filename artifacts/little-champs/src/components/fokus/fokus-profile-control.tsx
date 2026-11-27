import { useState, type ComponentProps } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { FamilyMember } from "@shared/schema";
import { EditMemberDialog } from "@/components/edit-member-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { FokusAvatar } from "./fokus-avatar";
import { getAvatarUrl } from "@/lib/skins";

/** Self-profile shortcut. Role changes remain exclusive to family settings. */
export function FokusProfileControl({ member }: { member: FamilyMember }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const update = useMutation({
    mutationFn: async (data: Parameters<ComponentProps<typeof EditMemberDialog>["onSubmit"]>[1]) => {
      const { role: _role, ...profile } = data;
      const response = await apiRequest("PUT", `/api/family-members/${member.id}`, profile);
      return response.json() as Promise<FamilyMember>;
    },
    onSuccess: (updatedMember) => {
      queryClient.setQueryData(["/api/family-members/current"], updatedMember);
      queryClient.setQueryData<FamilyMember[]>(["/api/family-members"], previous =>
        previous?.map(item => item.id === updatedMember.id ? updatedMember : item));
      queryClient.setQueryData<FamilyMember>(["/api/family-members/real"], previous =>
        previous?.id === updatedMember.id ? updatedMember : previous);
      for (const key of ["/api/family-members", "/api/family-members/current", "/api/family-members/real"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      setOpen(false);
    },
    onError: (error: Error) => toast({
      variant: "destructive",
      title: t("toast.failedUpdateProfile"),
      description: error.message || t("toast.unableUpdateProfile"),
    }),
  });

  return (
    <>
      <button
        type="button"
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
        aria-label={t("settings.editProfile")}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        data-testid="button-fokus-edit-profile"
      >
        <FokusAvatar
          name={member.displayName}
          color={member.color}
          size="sm"
          src={member.useCustomAvatar ? getAvatarUrl(null, member.avatarUrl, true, member.updatedAt) : undefined}
        />
      </button>
      {open && (
        <EditMemberDialog
          open={open}
          onOpenChange={setOpen}
          member={member}
          allowRoleEdit={false}
          deviceLinkRestricted={(member as FamilyMember & { hasActiveDeviceSessions?: boolean }).hasActiveDeviceSessions === true}
          isSubmitting={update.isPending}
          onSubmit={(_memberId, data) => update.mutate(data)}
        />
      )}
    </>
  );
}
