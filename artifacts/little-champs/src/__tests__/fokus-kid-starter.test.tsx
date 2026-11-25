// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FamilyMember } from "@shared/schema";
import { kidStarterVisible } from "../lib/kid-starter-gate";

const fokus = vi.hoisted(() => ({ active: true, ready: true, role: "child", eligible: true }));
vi.mock("@/hooks/use-fokus", () => ({ useFokus: () => fokus }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (k: string) => k }) }));
const apiRequest = vi.hoisted(() => vi.fn());
vi.mock("@/lib/queryClient", async (orig) => ({ ...(await orig<object>()), apiRequest }));

import { useStartSkin } from "../hooks/useStartSkin";
import { queryClient } from "../lib/queryClient";

afterEach(() => { cleanup(); queryClient.clear(); Object.assign(fokus, { active: true, ready: true }); });
const child = { id: "kid", role: "child", startSkinOptions: ["t-rex", "art-master"], startCompletedAt: null, freeStarterSkinId: null } as unknown as FamilyMember;
const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
const base = { isChild: true, hasOptions: true, pending: true, selecting: false, heldForThisMember: true, tourReady: false, error: false };

describe("new child with a pending starter in Fokus", () => {
  it("never shows the game starter while Fokus is active or unresolved", () => {
    expect(kidStarterVisible({ ...base, fokusGate: true })).toEqual({ active: false, show: false });
  });
  it("restores the original pending entry when Fokus is off", () => {
    expect(kidStarterVisible({ ...base, fokusGate: false })).toEqual({ active: true, show: true });
  });
  it("keeps stored starter data: no pending flag and no selection request in Fokus", () => {
    const { result } = renderHook(() => useStartSkin(child), { wrapper });
    expect(result.current.pending).toBe(false);
    result.current.choose("t-rex");
    expect(apiRequest).not.toHaveBeenCalled();
    expect(result.current.options.map((o) => o.id)).toEqual(["t-rex", "art-master"]);
  });
  it("also holds the starter while Fokus readiness is unresolved (no flash)", () => {
    Object.assign(fokus, { active: false, ready: false });
    const { result } = renderHook(() => useStartSkin(child), { wrapper });
    expect(result.current.pending).toBe(false);
  });
});
