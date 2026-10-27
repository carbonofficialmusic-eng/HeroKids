import { sql } from "drizzle-orm";
import { db } from "./db";

/** Additive startup migration, completed before serving requests on existing databases. */
export async function ensureFamilyPollTables() {
  await db.transaction(async tx => {
    await tx.execute(sql`CREATE TABLE IF NOT EXISTS family_polls (
      id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
      family_name varchar NOT NULL REFERENCES families(family_name) ON DELETE CASCADE,
      created_by varchar REFERENCES family_members(id) ON DELETE SET NULL,
      question text NOT NULL,
      kind varchar(12) NOT NULL CHECK (kind IN ('yes_no', 'custom')),
      options jsonb NOT NULL,
      results_visibility varchar(16) NOT NULL CHECK (results_visibility IN ('immediate', 'after_close')),
      parents_participate boolean NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      closed_at timestamptz
    )`);
    await tx.execute(sql`CREATE INDEX IF NOT EXISTS family_polls_family_created_idx ON family_polls(family_name, created_at)`);
    await tx.execute(sql`CREATE TABLE IF NOT EXISTS family_poll_votes (
      poll_id varchar NOT NULL REFERENCES family_polls(id) ON DELETE CASCADE,
      member_id varchar NOT NULL REFERENCES family_members(id) ON DELETE CASCADE,
      option_id varchar(64) NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (poll_id, member_id)
    )`);
  });
}
