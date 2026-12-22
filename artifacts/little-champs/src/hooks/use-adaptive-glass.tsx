import { useEffect, type ReactNode } from "react";
import { useFokus } from "@/hooks/use-fokus";
import "@/styles/adaptive-glass.css";

/**
 * Isolated CSS layer controller for the "Global Adaptive Glass Card Design System".
 * Permanently active (`html.lc-glass`) whenever Fokus Mode is NOT active.
 *
 * When Fokus Mode is active, `html.lc-glass` is removed and zero styles apply,
 * leaving Fokus Mode 100% untouched.
 */
export function AdaptiveGlassProvider({ children }: { children: ReactNode }) {
  const { active: fokusActive } = useFokus();
  const enabled = !fokusActive;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("lc-glass", enabled);
    return () => {
      root.classList.remove("lc-glass");
    };
  }, [enabled]);

  return <>{children}</>;
}
