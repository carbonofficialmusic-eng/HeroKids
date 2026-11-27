import { memberInitials } from "@/hooks/use-fokus";
import { cn } from "@/lib/utils";
import { useState } from "react";

/** Calm initials avatar used by Fokus surfaces. */
export function FokusAvatar({ name, color, size = "md", className, src }: { name?: string | null; color?: string | null; size?: "sm" | "md" | "lg"; className?: string; src?: string }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  return (
    <span
      className={cn("fk-avatar overflow-hidden", `fk-avatar-${size}`, className)}
      style={color ? ({ "--fk-member": color } as React.CSSProperties) : undefined}
      aria-hidden="true"
    >
      {src && src !== failedSrc
        ? <img src={src} alt="" className="h-full w-full object-cover" onError={() => setFailedSrc(src)} />
        : memberInitials(name)}
    </span>
  );
}
