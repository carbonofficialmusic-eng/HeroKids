import { describe, expect, it, vi } from "vitest";
const { mockDb } = vi.hoisted(() => ({ mockDb: {} as any }));
vi.mock("./db", () => ({ db: mockDb }));
import { dailyTaskProgress, families, taskAssignments, taskCompletions } from "@workspace/db";
import { DatabaseStorage } from "./storage";

function setup({ assigned = false, complete = true, snapshots = true } = {}) {
  const readTables: any[] = [];
  mockDb.select = () => {
    let table: any;
    const builder: any = {
      from(value: any) { table = value; readTables.push(value); return builder; },
      innerJoin() { return builder; }, where() { return builder; },
      orderBy() { return builder; }, limit() { return builder; },
      then(resolve: any, reject: any) {
        return Promise.resolve(table === taskAssignments ? assigned ? [{ memberId: "anna" }] : []
          : table === families ? [{ timezone: "Europe/Berlin" }]
          : table === dailyTaskProgress ? [
            { memberId: "anna", memberName: "Anna", executions: complete ? 2 : 1 },
            ...(complete ? [{ memberId: "ben", memberName: "Ben", executions: 1 }] : []),
          ] : table === taskCompletions && snapshots ? [
            { memberId: "anna", executions: 2, points: 7, roundId: "round" },
            { memberId: "ben", executions: 1, points: 3, roundId: "round" },
          ] : []).then(resolve, reject);
      },
    };
    return builder;
  };
  return { storage: new DatabaseStorage(), readTables };
}
const task = { id: "task", familyName: "family", recurrence: "daily",
  dailyTarget: 3, points: 999, isSharedTask: false, sharedMemberIds: null } as any;
describe("daily task contributor metadata", () => {
  it("reads actual saved point shares, not the editable task price", async () => {
    const { storage } = setup();
    expect(await storage.getUnassignedDailyContributors(task)).toEqual([
      { memberId: "anna", memberName: "Anna", executions: 2, points: 7 },
      { memberId: "ben", memberName: "Ben", executions: 1, points: 3 },
    ]);
  });
  it("does not claim final shares for partial progress", async () => {
    const { storage, readTables } = setup({ complete: false });
    expect(await storage.getUnassignedDailyContributors(task)).toEqual([
      { memberId: "anna", memberName: "Anna", executions: 1, points: null },
    ]);
    expect(readTables).not.toContain(taskCompletions);
  });
  it("does not fabricate an allocation when a legacy snapshot is missing", async () => {
    const { storage } = setup({ snapshots: false });
    expect((await storage.getUnassignedDailyContributors(task))?.every(row => row.points === null)).toBe(true);
  });
  it("excludes explicit assignments", async () => {
    const { storage, readTables } = setup({ assigned: true });
    expect(await storage.getUnassignedDailyContributors(task)).toBeUndefined();
    expect(readTables).not.toContain(dailyTaskProgress);
  });
  it.each([{ recurrence: "none" }, { dailyTarget: 1 }, { isShoppingList: true },
    { isSharedTask: true, sharedMemberIds: ["anna"] }])("excludes other modes: %j", async changes => {
    const { storage, readTables } = setup();
    expect(await storage.getUnassignedDailyContributors({ ...task, ...changes })).toBeUndefined();
    expect(readTables).toHaveLength(0);
  });
});
