import { describe, expect, it, vi } from "vitest";

const { mockDb } = vi.hoisted(() => ({ mockDb: {} as any }));
vi.mock("./db", () => ({ db: mockDb }));

import { familyMembers, rewardRedemptions, rewardSharingParticipants } from "@workspace/db";
import { DatabaseStorage } from "./storage";
import { InsufficientRewardSharingPointsError } from "./rewardSharingError";

function setup(options: {
  balance: number; cost?: number; memberId?: string;
  participants?: Array<{ id: string; memberId: string; pointsContributed: number }>;
}) {
  const memberId = options.memberId ?? "child";
  const participants = options.participants ?? [];
  const insert = vi.fn((table: unknown) => {
    expect(table).toBe(rewardSharingParticipants);
    return { values: (values: any) => ({ returning: async () => [{ id: "new-participant", ...values }] }) };
  });
  const locks: unknown[] = [];
  const tx = {
    select() {
      let table: unknown;
      const query: any = {
        from(value: unknown) { table = value; return query; },
        where() { return query; },
        for(mode: string) { expect(mode).toBe("update"); locks.push(table); return query; },
        limit() { return query; },
        then(resolve: any, reject: any) {
          const rows = table === rewardRedemptions
            ? [{ id: "reward", memberId: "owner", originalPointsSpent: options.cost ?? 200, sharingStatus: "sharing_active" }]
            : table === familyMembers
              ? [{ id: memberId, displayName: "Testkind", totalPoints: options.balance }]
              : participants;
          return Promise.resolve(rows).then(resolve, reject);
        },
      };
      return query;
    },
    insert,
    update: vi.fn(() => { throw new Error("Joining must not debit or refund points"); }),
  };
  mockDb.transaction = vi.fn(async (callback: any) => callback(tx));
  return { storage: new DatabaseStorage(), insert, locks, tx, memberId };
}

describe("shared-reward join balance check", () => {
  it("rejects 25 available points against a 100-point share before adding a participant", async () => {
    const { storage, insert, locks, tx } = setup({ balance: 25 });
    const result = storage.joinRewardSharing("reward", "child");
    await expect(result).rejects.toBeInstanceOf(InsufficientRewardSharingPointsError);
    await expect(result).rejects.toMatchObject({ requiredPoints: 100, availablePoints: 25 });
    expect(insert).not.toHaveBeenCalled();
    expect(tx.update).not.toHaveBeenCalled();
    expect(locks).toEqual([rewardRedemptions, familyMembers]);
  });

  it("allows the exact required balance without taking points at join time", async () => {
    const { storage, insert, tx } = setup({ balance: 100 });
    await expect(storage.joinRewardSharing("reward", "child")).resolves.toMatchObject({
      memberId: "child", pointsContributed: 0,
    });
    expect(insert).toHaveBeenCalledOnce();
    expect(tx.update).not.toHaveBeenCalled();
  });

  it("includes the owner and existing participants in the prospective split", async () => {
    const { storage } = setup({
      balance: 100, cost: 300,
      participants: [{ id: "previous", memberId: "another-child", pointsContributed: 0 }],
    });
    await expect(storage.joinRewardSharing("reward", "child")).resolves.toMatchObject({ memberId: "child" });
  });

  it("uses deterministic rounding instead of charging every member the ceiling", async () => {
    // Sorted IDs a, owner, z: a pays 34; owner/z each pay 33.
    const { storage } = setup({
      balance: 33, cost: 100, memberId: "z",
      participants: [{ id: "previous", memberId: "a", pointsContributed: 0 }],
    });
    await expect(storage.joinRewardSharing("reward", "z")).resolves.toMatchObject({ memberId: "z" });
  });

  it("does not create a duplicate participant on a retry after the balance changes", async () => {
    const existing = { id: "existing", memberId: "child", pointsContributed: 0 };
    const { storage, insert } = setup({ balance: 0, participants: [existing] });
    await expect(storage.joinRewardSharing("reward", "child")).resolves.toEqual(existing);
    expect(insert).not.toHaveBeenCalled();
  });
});
