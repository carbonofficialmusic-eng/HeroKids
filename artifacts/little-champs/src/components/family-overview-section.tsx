import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface Props {
  title: string;
  testId: string;
  count: number;
  children: ReactNode;
}

export function FamilyOverviewSection({ title, testId, count, children }: Props) {
  return (
    <Collapsible defaultOpen className="space-y-3">
      <h2 className="font-accent text-lg font-bold">
        <CollapsibleTrigger
          className="group flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-left hover-elevate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-testid={`toggle-${testId}`}
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="rounded-md bg-black/30 px-2.5 py-0.5 text-base font-bold text-white">{title}</span>
            <Badge variant="secondary" className="lc-section-counter shrink-0 rounded-full font-sans tabular-nums" data-testid={`count-${testId}`}>
              {count}
            </Badge>
          </span>
          <span className="lc-family-section-arrow flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card">
            <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          </span>
        </CollapsibleTrigger>
      </h2>
      <CollapsibleContent data-testid={`content-${testId}`}>
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
