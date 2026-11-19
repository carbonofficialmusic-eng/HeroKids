import { QueryObserver } from "@tanstack/react-query";
import { afterEach, describe, expect, it } from "vitest";
import { queryClient, replaceAuthenticatedSession } from "../lib/queryClient";

afterEach(() => queryClient.clear());

describe("authenticated household cache boundary", () => {
  it("updates the mounted auth observer while clearing the previous family's data", async () => {
    queryClient.setQueryData(["/api/auth/user"], { id: "previous-login" });
    queryClient.setQueryData(["/api/family-members/current"], { id: "previous-member" });
    const authObserver = new QueryObserver(queryClient, { queryKey: ["/api/auth/user"], enabled: false });
    const memberObserver = new QueryObserver(queryClient, { queryKey: ["/api/family-members/current"], enabled: false });
    const seen: unknown[] = [];
    const unsubscribeAuth = authObserver.subscribe(result => seen.push(result.data));
    const unsubscribeMember = memberObserver.subscribe(() => {});
    try {
      await replaceAuthenticatedSession({ id: "fresh-login" });
      expect(seen).toContainEqual({ id: "fresh-login" });
      expect(authObserver.getCurrentResult().data).toEqual({ id: "fresh-login" });
      expect(memberObserver.getCurrentResult().data).toBeUndefined();
      expect(queryClient.getQueryData(["/api/family-members/current"])).toBeUndefined();
      queryClient.setQueryData(["/api/auth/user"], { id: "later-login" });
      expect(authObserver.getCurrentResult().data).toEqual({ id: "later-login" });
    } finally {
      unsubscribeAuth();
      unsubscribeMember();
    }
  });
});
