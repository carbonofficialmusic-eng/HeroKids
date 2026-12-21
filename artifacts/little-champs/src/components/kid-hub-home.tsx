import { useTranslation } from "react-i18next";
import { Home } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export type KidHubView = "home" | "tasks" | "rewards" | "pinboard" | "leaderboard";

export function parseKidHubView(search: string): KidHubView {
  try {
    const params = new URLSearchParams(search);
    const v = params.get("view");
    if (v === "tasks" || v === "rewards" || v === "pinboard" || v === "leaderboard") {
      return v;
    }
  } catch {
    // Ignore malformed search params
  }
  return "home";
}

export function KidHubBackBar({
  onBack,
  rightSlot,
}: {
  onBack: () => void;
  rightSlot?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div
      className="mb-2 flex items-center justify-between gap-3"
      data-testid="kid-hub-subview-header"
    >
      <Button
        variant="outline"
        size="sm"
        onClick={onBack}
        data-testid="button-kid-hub-back"
        className="gap-2 rounded-full bg-background/30 backdrop-blur-sm border-border/40"
      >
        <Home className="h-4 w-4" />
        {t("rewardsBoard.backToDashboard", "Zurück zum Dashboard")}
      </Button>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}
