import { useEffect, type ReactNode } from "react";
import { useLocation } from "wouter";
import { useFokus } from "@/hooks/use-fokus";
import { AppLoadingScreen } from "@/components/app-loading-screen";

/**
 * Blocks collectible routes (skins gallery etc.) while Fokus is active.
 * Redirects to the role-appropriate overview; stored collection data is untouched.
 */
export function FokusCollectionGuard({ children }: { children: ReactNode }) {
  const { active, ready, role } = useFokus();
  const [, navigate] = useLocation();
  useEffect(() => {
    if (active) navigate(role === "child" ? "/kid-dashboard" : "/dashboard", { replace: true });
  }, [active, role, navigate]);
  if (!ready || active) return <AppLoadingScreen />;
  return <>{children}</>;
}
