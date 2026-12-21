import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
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
  hideBackButton = false,
}: {
  onBack: () => void;
  rightSlot?: ReactNode;
  hideBackButton?: boolean;
}) {
  const { t } = useTranslation();
  if (hideBackButton && !rightSlot) return null;
  return (
    <div
      className={`mb-2 flex items-center gap-3 ${hideBackButton ? "justify-end" : "justify-between"}`}
      data-testid="kid-hub-subview-header"
    >
      {!hideBackButton && (
        <Button
          variant="outline"
          size="sm"
          onClick={onBack}
          data-testid="button-kid-hub-back"
          className="lc-back-pill"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          {t("common.back", "Zurück")}
        </Button>
      )}
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}
