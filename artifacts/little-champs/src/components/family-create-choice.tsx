import { useTranslation } from "react-i18next";
import { Plus, Target, Vote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/** Compact create entry: choose between a family goal and a poll. */
export function FamilyCreateChoice({ onGoal, onPoll, className, testId = "button-family-create-choice", disabled }: { onGoal: () => void; onPoll: () => void; className?: string; testId?: string; disabled?: boolean }) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("familyPolls.createChoice")}
          className={className ?? "lc-icon-button bg-card border-2 border-border shadow-sm text-foreground flex-shrink-0"}
          data-testid={testId} disabled={disabled}>
          <Plus className="h-5 w-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onGoal} data-testid={`${testId}-goal`}><Target className="h-4 w-4 mr-2" />{t("familyPolls.chooseGoal")}</DropdownMenuItem>
        <DropdownMenuItem onSelect={onPoll} data-testid={`${testId}-poll`}><Vote className="h-4 w-4 mr-2" />{t("familyPolls.choosePoll")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
