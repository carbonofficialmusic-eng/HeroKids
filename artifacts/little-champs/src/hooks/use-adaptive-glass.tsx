import { useEffect, type ReactNode } from "react";
import { useFeatureFlags } from "@/hooks/useMinigamesFeature";
import { useFokus } from "@/hooks/use-fokus";
import "@/styles/adaptive-glass.css";

/**
 * Isolated CSS layer controller for the "Global Adaptive Glass Card Design System".
 * Toggles `html.lc-glass` ONLY when the admin feature flag (or test-family allowlist)
 * enables it AND Fokus Mode is NOT active.
 *
 * When OFF (or in Fokus Mode), `html.lc-glass` is removed and zero styles apply,
 * leaving both the classic Little Champs design and Fokus Mode 100% untouched.
 */
export function AdaptiveGlassProvider({ children }: { children: ReactNode }) {
  const { data } = useFeatureFlags();
  const { active: fokusActive } = useFokus();
  const enabled = data?.adaptive_glass_enabled === true && !fokusActive;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("lc-glass", enabled);
    return () => {
      root.classList.remove("lc-glass");
    };
  }, [enabled]);

  return <>{children}</>;
}
