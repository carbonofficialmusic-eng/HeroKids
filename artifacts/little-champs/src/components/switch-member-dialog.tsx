import { useState } from "react";
import { scrollFieldIntoView } from "@/lib/keyboard-scroll";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { WinnerAvatar } from "@/components/legacy-finale/legacy-winner-medal";
import { Check, User, Lock } from "lucide-react";
import type { FamilyMember, Family } from "@shared/schema";
import { getAvatarUrl } from "@/lib/skins";
import { useFokus } from "@/hooks/use-fokus";
import { FokusAvatar } from "@/components/fokus/fokus-avatar";

interface SwitchMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: FamilyMember[];
  currentMember: FamilyMember | null;
  familyData: { singleDeviceMode?: boolean } | null | undefined;
  onSwitch: (params: { memberId: string | null; pinCode?: string }) => void;
  isSubmitting?: boolean;
}

export function SwitchMemberDialog({ 
  open, 
  onOpenChange, 
  members,
  currentMember,
  familyData,
  onSwitch,
  isSubmitting = false
}: SwitchMemberDialogProps) {
  const { t } = useTranslation();
  const { active: fokusActive } = useFokus();
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(currentMember?.id || null);
  const [pinCode, setPinCode] = useState("");

  const selectedMember = members.find(m => m.id === selectedMemberId);
  const requiresPin = familyData?.singleDeviceMode && selectedMember?.role === "parent";

  // Stable order: founder (earliest parent) first, then other parents, then children — all by createdAt
  const sortedMembers = [...members].sort((a, b) => {
    if (a.role === b.role) {
      return new Date(a.createdAt ?? 0).getTime() - new Date(b.createdAt ?? 0).getTime();
    }
    return a.role === "parent" ? -1 : 1;
  });

  const handleSwitch = () => {
    // If PIN is required but empty, use default PIN "0000"
    const finalPinCode = requiresPin ? (pinCode || "0000") : undefined;
    onSwitch({ memberId: selectedMemberId, pinCode: finalPinCode });
    setPinCode("");
  };

  const handleSwitchBack = () => {
    onSwitch({ memberId: null });
    setPinCode("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="lc-member-switch sm:max-w-[425px] max-h-[90vh] flex flex-col" data-testid="dialog-switch-member">
        <DialogHeader>
          <DialogTitle>{t('memberDialogs.switchMember')}</DialogTitle>
          <DialogDescription>
            {t('memberDialogs.switchMemberDesc')}
          </DialogDescription>
        </DialogHeader>
        
        <div className="lc-member-switch-list space-y-4 py-4 overflow-y-auto flex-1 min-h-0">
          <div className="space-y-2 pr-1">
            {sortedMembers.map((member) => (
              <div key={member.id}>
                <button
                  onClick={() => {
                    if (member.isPaused) return;
                    setSelectedMemberId(member.id);
                    setPinCode("");
                  }}
                  disabled={!!member.isPaused}
                  className={`lc-member-switch-option w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
                    member.isPaused
                      ? 'bg-muted/40 opacity-50 cursor-not-allowed'
                      : selectedMemberId === member.id
                      ? 'bg-accent hover-elevate active-elevate-2'
                      : 'bg-card hover-elevate active-elevate-2'
                  }`}
                  data-testid={`button-select-member-${member.id}`}
                >
                  <WinnerAvatar memberId={member.id}>
                    {fokusActive ? (
                      <FokusAvatar
                        name={member.displayName}
                        color={member.color}
                        className="!h-10 !w-10"
                        src={member.useCustomAvatar
                          ? getAvatarUrl(null, member.avatarUrl, true, member.updatedAt)
                          : undefined}
                      />
                    ) : (
                    <Avatar className="h-10 w-10" style={{ borderWidth: "3px", borderStyle: "solid", borderColor: member.color }}>
                      <AvatarImage src={getAvatarUrl(member.activeSkinId, member.avatarUrl, member.useCustomAvatar, member.updatedAt)} alt={member.displayName} />
                      <AvatarFallback style={{ backgroundColor: member.color }}>
                        <User className="h-5 w-5" />
                      </AvatarFallback>
                    </Avatar>
                    )}
                  </WinnerAvatar>
                  
                  <div className="flex-1 text-left">
                    <div className={`font-medium flex items-center gap-2 ${member.isPaused ? "line-through text-muted-foreground" : ""}`}>
                      {member.displayName}
                      {familyData?.singleDeviceMode && member.role === "parent" && !member.isPaused && (
                        <Lock className="h-3 w-3 text-muted-foreground" />
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {member.isPaused
                        ? t('memberDialogs.paused', 'Pausiert')
                        : member.role === "parent"
                        ? t('settings.parent')
                        : t('settings.child')}
                    </div>
                  </div>
                  
                  {selectedMemberId === member.id && !member.isPaused && (
                    <Check className="h-5 w-5 text-primary" data-testid={`icon-selected-${member.id}`} />
                  )}
                </button>

                {/* PIN Code Input - shown directly below the selected parent */}
                {selectedMemberId === member.id && familyData?.singleDeviceMode && member.role === "parent" && (
                  <div className="lc-member-switch-pin mt-2 space-y-2 p-4 rounded-lg border bg-accent/20">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Lock className="h-4 w-4" />
                      <span>{t('memberDialogs.pinRequired')}</span>
                    </div>
                    <Label htmlFor="pin-input-switch" className="text-sm text-muted-foreground">
                      {t('memberDialogs.enterPinFor', { name: member.displayName })}
                    </Label>
                    <Input
                      id="pin-input-switch"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={4}
                      value={pinCode}
                      onFocus={(e) => scrollFieldIntoView(e.currentTarget)}
                      onChange={(e) => {
                        const value = e.target.value.replace(/[^0-9]/g, '');
                        setPinCode(value);
                      }}
                      placeholder="0000"
                      className="text-center text-2xl tracking-widest font-mono"
                      data-testid="input-switch-pin"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        
        <DialogFooter className="lc-member-switch-actions flex-row gap-2 sm:gap-2 flex-shrink-0">
          <Button
            variant="outline"
            onClick={handleSwitchBack}
            disabled={isSubmitting || familyData?.singleDeviceMode === true}
            data-testid="button-switch-back"
          >
            {t('memberDialogs.switchBackToMe')}
          </Button>
          <Button
            onClick={handleSwitch}
            disabled={isSubmitting || (requiresPin && pinCode.length > 0 && pinCode.length < 4)}
            data-testid="button-confirm-switch"
          >
            {isSubmitting ? t('memberDialogs.switching') : t('memberDialogs.switch')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
