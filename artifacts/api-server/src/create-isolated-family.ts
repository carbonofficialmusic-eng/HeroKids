import { randomBytes } from "node:crypto";
import type { Family, InsertFamily } from "@workspace/db";

export class FamilyNameTakenError extends Error {
  readonly status = 409;
  readonly code = "FAMILY_NAME_TAKEN";
  constructor() {
    super("Dieser Familienname ist bereits vergeben. Wähle einen anderen Namen oder tritt mit dem Familiencode bei.");
  }
}

interface FamilyRepository {
  getFamily(name: string): Promise<Family | undefined>;
  createFamily(data: InsertFamily): Promise<Family>;
}

/** Creating a household must never become an implicit invitation to an existing one. */
export async function createIsolatedFamily(repository: FamilyRepository, name: string): Promise<Family> {
  if (await repository.getFamily(name)) throw new FamilyNameTakenError();
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const joinCode = Array.from(randomBytes(6), b => alphabet[b % alphabet.length]).join("");
  try {
    return await repository.createFamily({ familyName: name, joinCode, subscriptionTier: "free" });
  } catch (error) {
    // A concurrent signup may have claimed the name after the first check.
    if ((error as { code?: string }).code === "23505" && await repository.getFamily(name)) {
      throw new FamilyNameTakenError();
    }
    throw error;
  }
}
