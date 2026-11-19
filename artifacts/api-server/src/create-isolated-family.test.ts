import { describe, expect, it, vi } from "vitest";
import { createIsolatedFamily, FamilyNameTakenError } from "./create-isolated-family";

describe("new family isolation", () => {
  it("rejects an existing family name without creating or joining anything", async () => {
    const repository = { getFamily: vi.fn().mockResolvedValue({ familyName: "Existing" }), createFamily: vi.fn() };
    await expect(createIsolatedFamily(repository, "Existing")).rejects.toMatchObject({
      status: 409, code: "FAMILY_NAME_TAKEN",
    });
    expect(repository.createFamily).not.toHaveBeenCalled();
  });

  it("creates a separate Free family with a new join code", async () => {
    const repository = {
      getFamily: vi.fn().mockResolvedValue(undefined),
      createFamily: vi.fn().mockImplementation(async data => ({ ...data, id: "new" })),
    };
    const family = await createIsolatedFamily(repository, "New household");
    expect(family).toMatchObject({ familyName: "New household", subscriptionTier: "free" });
    expect(family.joinCode).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
    expect(repository.createFamily).toHaveBeenCalledTimes(1);
  });

  it("does not join a family claimed by a concurrent registration", async () => {
    const repository = {
      getFamily: vi.fn().mockResolvedValueOnce(undefined).mockResolvedValueOnce({ familyName: "Race" }),
      createFamily: vi.fn().mockRejectedValue({ code: "23505" }),
    };
    await expect(createIsolatedFamily(repository, "Race")).rejects.toBeInstanceOf(FamilyNameTakenError);
    expect(repository.createFamily).toHaveBeenCalledTimes(1);
  });

  it("does not hide unrelated database errors", async () => {
    const failure = new Error("database unavailable");
    const repository = { getFamily: vi.fn().mockResolvedValue(undefined), createFamily: vi.fn().mockRejectedValue(failure) };
    await expect(createIsolatedFamily(repository, "New")).rejects.toBe(failure);
  });
});
