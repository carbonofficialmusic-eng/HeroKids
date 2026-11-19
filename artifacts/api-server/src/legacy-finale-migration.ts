import { sql } from "drizzle-orm";
import { db } from "./db";

/** Existing families remain opted out; only newly created families get a choice. */
export async function ensureLegacyFinaleTable() {
  await db.transaction(async tx => {
    await tx.execute(sql`CREATE TABLE IF NOT EXISTS legacy_finales (
      family_name varchar PRIMARY KEY REFERENCES families(family_name) ON DELETE CASCADE,
      enabled boolean NOT NULL DEFAULT false,
      prize varchar(140) NOT NULL DEFAULT '',
      decision_pending boolean NOT NULL DEFAULT false,
      excluded_member_ids text[] NOT NULL DEFAULT ARRAY[]::text[],
      winner_event_id varchar UNIQUE,
      winner_member_id varchar,
      winner_display_name text,
      won_at timestamptz,
      winner_prize varchar(140),
      acknowledged_at timestamptz
    )`);
    await tx.execute(sql`INSERT INTO legacy_finales (family_name)
      SELECT family_name FROM families ON CONFLICT (family_name) DO NOTHING`);
  });
}
