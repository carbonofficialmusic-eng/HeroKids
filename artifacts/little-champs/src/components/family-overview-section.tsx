import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface Props {
  title: string;
  testId: string;
  children: ReactNode;
}

export function FamilyOverviewSection({ title, testId, children }: Props) {
  return (
    <Collapsible defaultOpen className="space-y-3">
      <h2 className="font-accent text-lg font-bold">
        <CollapsibleTrigger
          className="group flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-testid={`toggle-${testId}`}
        >
          <span>{title}</span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card">
            <ChevronDown className="h-4 w-4 transition-transform group-data-[state=closed]:-rotate-90 motion-reduce:transition-none" aria-hidden="true" />
          </span>
        </CollapsibleTrigger>
      </h2>
      <CollapsibleContent data-testid={`content-${testId}`}>
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
