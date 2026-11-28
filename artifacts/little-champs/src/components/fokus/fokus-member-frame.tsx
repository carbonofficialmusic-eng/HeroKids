import type { ReactNode } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { FamilyMember } from "@shared/schema";
import { NotificationBell } from "@/components/notification-bell";
import { ProfileMenu } from "@/components/profile-menu";
import { SwitchMemberDialog } from "@/components/switch-member-dialog";
import { useWebSocket } from "@/hooks/useWebSocket";
import { AppLoadingScreen } from "@/components/app-loading-screen";
import { FokusMemberShell } from "./fokus-member-shell";
import { useFokusMemberSwitch } from "./use-fokus-member-switch";
import { FokusProfileControl } from "./fokus-profile-control";

/** Member Fokus frame for pages outside the member board (same shell, same 4-item nav). */
export function FokusMemberFrame({ title, back, children }: { title: string; back?: ReactNode; children: ReactNode }) {
  const [, navigate] = useLocation();
  const { data: member } = useQuery<FamilyMember>({ queryKey: ["/api/family-members/current"] });
  const { data: realMember } = useQuery<FamilyMember>({ queryKey: ["/api/family-members/real"] });
  const { data: members = [] } = useQuery<FamilyMember[]>({ queryKey: ["/api/family-members"], enabled: !!member });
  const { data: family } = useQuery<{ familyName: string; language?: string }>({ queryKey: ["/api/families/current"], enabled: !!member });
  const sw = useFokusMemberSwitch();
  useWebSocket(member?.familyName || null);
  if (!member) return <AppLoadingScreen />;
  const isRealParent = realMember?.role === "parent";
  return (
    <>
      <FokusMemberShell
        memberName={member.displayName}
        memberColor={member.color}
        groupName={family?.familyName ?? member.familyName}
        points={member.totalPoints}
        totalEarned={(member as any).totalEarned ?? 0}
        title={title}
        back={back}
        profile={<FokusProfileControl member={member} />}
        actions={(<>
          <NotificationBell familyLanguage={family?.language ?? "en"} memberRole={member.role} />
          <ProfileMenu
            member={member}
            isParent={false}
            isRealParent={isRealParent}
            familyMemberCount={members.length}
            onEditProfile={() => navigate("/kid-dashboard?edit=profile")}
            onSwitchMember={() => sw.setOpen(true)}
          />
        </>)}
      >
        <div className="fk-embed fk-embed-member">{children}</div>
      </FokusMemberShell>
      {isRealParent && (
        <SwitchMemberDialog
          open={sw.open}
          onOpenChange={sw.setOpen}
          members={members}
          currentMember={member}
          familyData={family as any}
          onSwitch={(params) => sw.switchTo(params)}
          isSubmitting={sw.isPending}
        />
      )}
    </>
  );
}
