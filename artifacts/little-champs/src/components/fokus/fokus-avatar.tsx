import { memberInitials } from "@/hooks/use-fokus";
import { cn } from "@/lib/utils";

/** Calm initials avatar used by Fokus surfaces. */
export function FokusAvatar({ name, color, size = "md", className }: { name?: string | null; color?: string | null; size?: "sm" | "md" | "lg"; className?: string }) {
  return (
    <span
      className={cn("fk-avatar", `fk-avatar-${size}`, className)}
      style={color ? ({ "--fk-member": color } as React.CSSProperties) : undefined}
      aria-hidden="true"
    >
      {memberInitials(name)}
    </span>
  );
}
