import { ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export function FamilyGoalsViewAll({ hasMore }: { hasMore: boolean }) {
  const { t } = useTranslation();
  if (!hasMore) return null;
  return (
    <Button variant="ghost" size="icon" asChild
      className="lc-icon-button bg-card border-2 border-border shadow-sm text-foreground flex-shrink-0"
      data-testid="button-view-all-family-goals">
      <Link href="/family-goals" aria-label={t("dashboard.viewAll")}
        onClick={() => sessionStorage.setItem("dashboardScrollTarget", "section-family-goals")}>
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </Link>
    </Button>
  );
}
