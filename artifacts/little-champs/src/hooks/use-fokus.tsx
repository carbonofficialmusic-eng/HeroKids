import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import type { FamilyMember } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { isNativePlatform } from "@/lib/platform";
import { useTheme } from "@/components/theme-provider";
import "@/components/fokus/fokus.css";
import { applyFokusTerms, restoreFokusTerms } from "@/components/fokus/fokus-terms";

/**
 * Fokus: optional, web-only Family Pro presentation.
 * Effective only when the authenticated family has fokusEnabled AND the exact
 * Family Pro tier ("family_hero") AND we are not on a native shell.
 * Never writes game data; only switches presentation.
 */
export type FokusFamily = {
  familyName?: string;
  subscriptionTier?: string;
  fokusEnabled?: boolean;
};

type FokusState = {
  /** Fokus presentation is in effect for this session. */
  active: boolean;
  /** Family data for the current member has resolved (avoid route flashes). */
  ready: boolean;
  /** Current profile role in the active family. */
  role: "parent" | "child" | null;
  /** Web + Family Pro — the switch may be turned on. */
  eligible: boolean;
};

const FokusContext = createContext<FokusState>({ active: false, ready: true, role: null, eligible: false });

export const FOKUS_TIER = "family_hero";

export function FokusProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const native = isNativePlatform();
  const { setScopedLight } = useTheme();

  const { data: member, isLoading: memberLoading } = useQuery<FamilyMember>({
    queryKey: ["/api/family-members/current"],
    enabled: isAuthenticated && !native,
  });
  const { data: family, isLoading: familyLoading } = useQuery<FokusFamily>({
    queryKey: ["/api/families/current"],
    enabled: isAuthenticated && !native && !!member,
    // Global defaults never refetch on focus; Fokus must follow plan expiry and
    // settings changes even on pages without an active websocket.
    refetchOnWindowFocus: true,
    refetchInterval: isAuthenticated && !native && !!member ? 30_000 : false,
  });

  // Guard against a cached family belonging to a previous session/profile.
  const familyMatches = !!family?.familyName && !!member?.familyName && family.familyName === member.familyName;
  const eligible = !native && isAuthenticated && familyMatches && family?.subscriptionTier === FOKUS_TIER;
  const active = eligible && family?.fokusEnabled === true;
  const ready = native || !isAuthenticated || (!memberLoading && (!member || !familyLoading));
  const role = active && member ? (member.role === "parent" ? "parent" : "child") : null;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("lc-fokus", active);
    root.classList.toggle("lc-fokus-member", active && role === "child");
    setScopedLight(active);
    if (active) applyFokusTerms(); else restoreFokusTerms();
    return () => {
      restoreFokusTerms();
      root.classList.remove("lc-fokus", "lc-fokus-member");
      setScopedLight(false);
    };
  }, [active, role, setScopedLight]);

  return (
    <FokusContext.Provider value={{ active, ready, role, eligible }}>
      {children}
    </FokusContext.Provider>
  );
}

export function useFokus() {
  return useContext(FokusContext);
}

/** Initials for calm member avatars. */
export function memberInitials(name?: string | null) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  const first = Array.from(parts[0])[0] ?? "";
  const second = parts.length > 1 ? Array.from(parts[parts.length - 1])[0] ?? "" : Array.from(parts[0])[1] ?? "";
  return (first + second).toLocaleUpperCase();
}
