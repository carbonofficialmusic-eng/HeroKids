import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import type { FamilyMember } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { isNativePlatform } from "@/lib/platform";
import { Capacitor } from "@capacitor/core";
import { useTheme } from "@/components/theme-provider";
import "@/components/fokus/fokus.css";
import { applyFokusTerms, restoreFokusTerms } from "@/components/fokus/fokus-terms";

/**
 * Fokus: optional Family Pro presentation for Web and the existing iOS app.
 * Effective only when the authenticated family has fokusEnabled AND the exact
 * Family Pro tier ("family_hero") AND this is Web or native iOS.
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
  /** True when the signed-in user already belongs to a family member profile. */
  hasMember: boolean;
  /** Current profile role in the active family. */
  role: "parent" | "child" | null;
  /** Web/iOS + Family Pro — the switch may be turned on. */
  eligible: boolean;
  /** Native iOS-specific presentation, only while Fokus is active. */
  ios: boolean;
};

const FokusContext = createContext<FokusState>({ active: false, ready: true, hasMember: false, role: null, eligible: false, ios: false });

export const FOKUS_TIER = "family_hero";

/** Do not accidentally enable Fokus on Android or the separate TV surface. */
export function getFokusPlatform(): "web" | "ios" | "unsupported" {
  if (!isNativePlatform()) return "web";
  return Capacitor.getPlatform() === "ios" ? "ios" : "unsupported";
}

export function FokusProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const platform = getFokusPlatform();
  const supported = platform !== "unsupported";
  const { setScopedLight } = useTheme();

  const { data: member, isLoading: memberLoading, isError: memberError } = useQuery<FamilyMember>({
    queryKey: ["/api/family-members/current"],
    enabled: isAuthenticated && supported,
    refetchOnMount: false,
  });
  const { data: family, isLoading: familyLoading, isError: familyError } = useQuery<FokusFamily>({
    queryKey: ["/api/families/current"],
    enabled: isAuthenticated && supported && !!member,
    // Global defaults never refetch on focus; Fokus must follow plan expiry and
    // settings changes even on pages without an active websocket.
    refetchOnWindowFocus: true,
    refetchInterval: isAuthenticated && supported && !!member ? 30_000 : false,
  });

  // Guard against a cached family belonging to a previous session/profile.
  const familyMatches = !!family?.familyName && !!member?.familyName && family.familyName === member.familyName;
  const eligible = supported && isAuthenticated && familyMatches && family?.subscriptionTier === FOKUS_TIER;
  const active = eligible && family?.fokusEnabled === true;
  const ios = active && platform === "ios";
  const ready = !supported || !isAuthenticated || ((!memberLoading || memberError) && (!member || !familyLoading || familyError));
  const hasMember = !!member;
  const role = active && member ? (member.role === "parent" ? "parent" : "child") : null;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("lc-fokus", active);
    root.classList.toggle("lc-fokus-member", active && role === "child");
    root.classList.toggle("lc-fokus-ios", ios);
    setScopedLight(active);
    if (active) applyFokusTerms(); else restoreFokusTerms();
    return () => {
      restoreFokusTerms();
      root.classList.remove("lc-fokus", "lc-fokus-member", "lc-fokus-ios");
      setScopedLight(false);
    };
  }, [active, role, ios, setScopedLight]);

  return (
    <FokusContext.Provider value={{ active, ready, hasMember, role, eligible, ios }}>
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
