import { describe, expect, it } from "vitest";
import { getRecentProfilePhotos } from "@shared/avatar-preferences";
import { getRecentProfilePhotos as getServerRecentPhotos } from "../../../api-server/src/shared/avatar-preferences";

describe("recent profile photos", () => {
  it("keeps the server and client history rules identical", () => {
    const member = { avatarUrl: "/objects/current", avatarHistory: [null, "/objects/older", "/assets/skin"] };
    for (const next of [undefined, "/objects/new", "/assets/default"]) {
      expect(getServerRecentPhotos(member, next)).toEqual(getRecentProfilePhotos(member, next));
    }
  });
  it("preserves the previous photo even when its history is missing", () => {
    expect(getRecentProfilePhotos({ avatarUrl: "/objects/old" }, "/objects/new"))
      .toEqual(["/objects/new", "/objects/old"]);
  });

  it("keeps the three most recent unique photos", () => {
    expect(getRecentProfilePhotos({
      avatarUrl: "/objects/current",
      avatarHistory: ["/objects/current", "/objects/older", "/objects/oldest"],
    }, "/objects/new")).toEqual(["/objects/new", "/objects/current", "/objects/older"]);
  });

  it("does not evict photos when selecting a default avatar", () => {
    expect(getRecentProfilePhotos({
      avatarUrl: "/objects/current",
      avatarHistory: ["/objects/older", "/objects/oldest"],
    }, "/assets/skin.png")).toEqual(["/objects/current", "/objects/older", "/objects/oldest"]);
  });

  it("filters invalid entries and moves a reused photo to the front", () => {
    expect(getRecentProfilePhotos({
      avatarUrl: "/assets/default.png",
      avatarHistory: [null, "/objects/a", "/objects/b", "/objects/c", "/assets/skin.png"],
    }, "/objects/b")).toEqual(["/objects/b", "/objects/a", "/objects/c"]);
  });
});
