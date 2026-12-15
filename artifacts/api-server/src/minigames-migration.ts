import { sql } from "drizzle-orm";
import { db } from "./db";

/** Additive, idempotent migration. Families default to ON once the admin feature flag is enabled. */
export async function ensureMinigamesSetting() {
  await db.execute(sql`ALTER TABLE families
    ADD COLUMN IF NOT EXISTS minigames_enabled boolean NOT NULL DEFAULT true`);
}
