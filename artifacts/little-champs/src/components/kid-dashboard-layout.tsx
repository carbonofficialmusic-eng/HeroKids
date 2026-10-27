import type { ReactNode } from "react";
import { LayoutGrid, LayoutList } from "lucide-react";
import { Button } from "@/components/ui/button";
import "./kid-dashboard-layout.css";

export function KidDashboardViewToggle({ view, onChange, gridLabel, listLabel }: {
  view: "list" | "grid";
  onChange: (view: "list" | "grid") => void;
  gridLabel: string;
  listLabel: string;
}) {
  const grid = view === "grid";
  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={() => onChange(grid ? "list" : "grid")}
      aria-pressed={grid}
      aria-label={grid ? listLabel : gridLabel}
      title={grid ? listLabel : gridLabel}
      className={`gap-2 bg-card border-2 border-border shadow-sm toggle-elevate${grid ? " toggle-elevated" : ""}`}
      data-testid="button-kid-view-toggle"
    >
      {grid ? <LayoutGrid className="h-4 w-4" /> : <LayoutList className="h-4 w-4" />}
      {grid ? gridLabel : listLabel}
    </Button>
  );
}

export function KidRewardGrid({ compact, section, listClassName, children }: {
  compact: boolean;
  section: string;
  listClassName: string;
  children: ReactNode;
}) {
  return (
    <div data-testid={`kid-${section}-layout`} data-compact={compact}
      className={compact ? "lc-kid-reward-compact-grid" : listClassName}>
      {children}
    </div>
  );
}
