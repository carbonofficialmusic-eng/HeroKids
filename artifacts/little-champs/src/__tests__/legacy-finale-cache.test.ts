import { afterEach, expect, it, vi } from "vitest";
import type { QueryClient } from "@tanstack/react-query";

const qc = vi.hoisted(() => ({ client: null as unknown as QueryClient }));
vi.mock("@/lib/queryClient", async () => {
  const { QueryClient } = await import("@tanstack/react-query");
  qc.client = new QueryClient();
  class ApiError extends Error { status = 0; data: unknown; }
  return {
    queryClient: qc.client,
    ApiError,
    apiRequest: vi.fn(async () => ({ json: async () => ({ enabled: true, prize: "", decisionPending: false, canManage: true, currentMemberId: "parent", winner: null, completedMemberNames: [], skinAccessLimited: false }) })),
  };
});
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: true }) }));

import { MutationObserver } from "@tanstack/react-query";
import { LEGACY_FINALE_KEY } from "@/hooks/useLegacyFinale";

afterEach(() => qc.client.clear());

it("writes the PUT response only to the responding member key and never leaks canManage", async () => {
  const child = { enabled: false, prize: "", decisionPending: false, canManage: false, currentMemberId: "child", winner: null, completedMemberNames: [], skinAccessLimited: false };
  qc.client.setQueryData([LEGACY_FINALE_KEY, "child"], child);
  qc.client.setQueryData([LEGACY_FINALE_KEY, "parent"], { ...child, canManage: true, currentMemberId: "parent" });
  const mod = await import("@/hooks/useLegacyFinale");
  const obs = new MutationObserver(qc.client, {
    mutationFn: async () => ({ ...child, enabled: true, canManage: true, currentMemberId: "parent" }),
    onSuccess: (status: typeof child) => mod.applyLegacyFinaleUpdate(status),
  });
  await obs.mutate();
  expect((qc.client.getQueryData([LEGACY_FINALE_KEY, "child"]) as typeof child).canManage).toBe(false);
  expect((qc.client.getQueryData([LEGACY_FINALE_KEY, "parent"]) as typeof child).enabled).toBe(true);
  expect(qc.client.getQueryState([LEGACY_FINALE_KEY, "child"])?.isInvalidated).toBe(true);
});
