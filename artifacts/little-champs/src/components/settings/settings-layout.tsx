import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/** One related group per card, with a quiet uppercase label. */
export function SettingsGroup({
  title,
  description,
  icon: Icon,
  children,
  testId,
  id,
  tone = "default",
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  children: ReactNode;
  testId?: string;
  id?: string;
  tone?: "default" | "danger";
}) {
  return (
    <section id={id} className="lc-settings-group space-y-3 p-4 sm:p-5" data-testid={testId}>
      <div className="flex items-center gap-2 px-1">
        {Icon && <Icon className={`h-4 w-4 ${tone === "danger" ? "text-destructive" : "text-primary"}`} />}
        <h3 className={`text-sm font-bold uppercase tracking-wide ${tone === "danger" ? "text-destructive" : "text-muted-foreground"}`}>{title}</h3>
      </div>
      {description && <p className="px-1 text-sm text-muted-foreground">{description}</p>}
      <div className={`rounded-2xl border bg-card shadow-sm divide-y ${tone === "danger" ? "border-destructive/40" : ""}`}>
        {children}
      </div>
    </section>
  );
}

/** Compact row: label + short description left, control right. */
export function SettingsRow({
  label,
  description,
  htmlFor,
  control,
  children,
  testId,
  stack = false,
}: {
  label: ReactNode;
  description?: ReactNode;
  htmlFor?: string;
  control?: ReactNode;
  children?: ReactNode;
  testId?: string;
  stack?: boolean;
}) {
  return (
    <div className="px-4 py-3.5" data-testid={testId}>
      <div className={`flex gap-3 ${stack ? "flex-col" : "flex-col sm:flex-row sm:items-center sm:justify-between"}`}>
        <div className="min-w-0 flex-1 space-y-0.5">
          {htmlFor ? (
            <label htmlFor={htmlFor} className="block text-base font-semibold leading-snug">{label}</label>
          ) : (
            <div className="text-base font-semibold leading-snug">{label}</div>
          )}
          {description && <div className="text-sm text-muted-foreground">{description}</div>}
        </div>
        {control && <div className="shrink-0">{control}</div>}
      </div>
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}

/** Row that opens details in place; summary stays visible when closed. */
export function SettingsDisclosure({
  label,
  summary,
  children,
  testId,
  defaultOpen = false,
}: {
  label: ReactNode;
  summary?: ReactNode;
  children: ReactNode;
  testId: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = `${testId}-panel`;
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40"
        data-testid={`button-toggle-${testId}`}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold leading-snug">{label}</span>
          {summary && <span className="block text-sm text-muted-foreground" data-testid={`text-summary-${testId}`}>{summary}</span>}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div id={panelId} className="px-4 pb-4" data-testid={`panel-${testId}`}>
          {children}
        </div>
      )}
    </div>
  );
}
