import { sql } from "drizzle-orm";
import { db } from "./db";

/** Additive, idempotent migration. Both new and existing families remain OFF. */
export async function ensureFokusSetting() {
  await db.execute(sql`ALTER TABLE families
    ADD COLUMN IF NOT EXISTS fokus_enabled boolean NOT NULL DEFAULT false`);
}
