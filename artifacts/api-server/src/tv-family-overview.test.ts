import { describe, expect, it } from "vitest";
import { buildTvFamilyOverview, tvFamilyDay } from "./tv-family-overview";

describe("family TV overview", () => {
  it("returns real per-profile points and discovered stars, including zero, without leaking unrelated stats",()=>{
    const now=new Date("2026-10-30T10:00:00Z");
    const stats=[
      {memberId:"child",totalPoints:1234,starsFound:7,totalStars:48,pin:"never-share"},
      {memberId:"parent",totalPoints:0,starsFound:0,totalStars:48},
      {memberId:"other-family",totalPoints:999,starsFound:48,totalStars:48},
    ];
    const result=buildTvFamilyOverview(["child","parent"],[],[],"Europe/Berlin",now,stats);
    expect(result.members).toEqual([
      {memberId:"child",completedToday:0,totalPoints:1234,starsFound:7,totalStars:48},
      {memberId:"parent",completedToday:0,totalPoints:0,starsFound:0,totalStars:48},
    ]);
    expect(JSON.stringify(result)).not.toContain("never-share");
    expect(JSON.stringify(result)).not.toContain("other-family");
  });
  it("uses the family's date rather than UTC and excludes unapproved or other-member activity", () => {
    const result = buildTvFamilyOverview(["child", "parent"], [
      { memberId: "child", status: "approved", completedAt: "2026-10-29T23:30:00Z" },
      { memberId: "parent", status: "approved", completedAt: "2026-10-30T22:59:59Z" },
      { memberId: "child", status: "approved", completedAt: "2026-10-30T23:00:00Z" },
      { memberId: "child", status: "pending", completedAt: "2026-10-30T12:00:00Z" },
      { memberId: "other-family", status: "approved", completedAt: "2026-10-30T12:00:00Z" },
      { memberId: "child", status: "approved", completedAt: null },
    ], [], "Europe/Berlin", new Date("2026-10-30T10:00:00Z"));
    expect(result.completedToday).toBe(2);
    expect(result.members).toEqual([{ memberId: "child", completedToday: 1 }, { memberId: "parent", completedToday: 1 }]);
  });
  it.each([
    ["2026-03-29T10:00:00Z", 23],
    ["2026-10-25T10:00:00Z", 25],
  ])("handles the DST day %s", (date, hours) => {
    const day = tvFamilyDay("Europe/Berlin", new Date(date));
    expect((day.end.getTime() - day.start.getTime()) / 3600000).toBe(hours);
  });
  it("returns only active, sanitized goals and explicitly empty progress", () => {
    const goal = { id: "goal", title: "Familienausflug", currentPoints: 10, targetPoints: 20, isActive: true, completedAt: null, secret: "never-share" };
    const result = buildTvFamilyOverview(["child"], [], [goal, { ...goal, id: "archived", isActive: false }], "Asia/Tokyo");
    expect(result.completedToday).toBe(0);
    expect(result.goals).toEqual([{ id: "goal", title: "Familienausflug", currentPoints: 10, targetPoints: 20, completed: false }]);
    expect(JSON.stringify(result)).not.toContain("never-share");
  });
});
