import { describe, expect, it } from "vitest";
import { canEnableFokus, fokusUpdateError } from "./fokus-policy";

describe("Fokus entitlement and settings authorization", () => {
  it("is exclusive to the actual Family Pro tier, not a lower-tier trial", () => {
    for (const tier of [undefined, null, "", "free", "family", "family_plus", "family_pro"]) {
      expect(canEnableFokus(tier)).toBe(false);
      expect(fokusUpdateError("parent", tier, true)).toBe("FAMILY_PRO_REQUIRED");
    }
    expect(canEnableFokus("family_hero")).toBe(true);
    expect(fokusUpdateError("parent", "family_hero", true)).toBeNull();
  });

  it("never grants a child setting access, even in a Pro family", () => {
    expect(fokusUpdateError("child", "family_hero", true)).toBe("PARENT_REQUIRED");
    expect(fokusUpdateError("child", "family_hero", false)).toBe("PARENT_REQUIRED");
  });

  it("lets a parent turn Fokus off after downgrade without data loss", () => {
    for (const tier of ["free", "family", "family_plus", "family_hero"]) {
      expect(fokusUpdateError("parent", tier, false)).toBeNull();
    }
  });
});
