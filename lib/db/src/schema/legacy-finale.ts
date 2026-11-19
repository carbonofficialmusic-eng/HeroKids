import { sql } from "drizzle-orm";
import { pgTable, varchar, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { families } from "./schema";

/** One family, one finale. The winner snapshot survives profile deletion. */
export const legacyFinales = pgTable("legacy_finales", {
  familyName: varchar("family_name").primaryKey().references(() => families.familyName, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(false),
  prize: varchar("prize", { length: 140 }).notNull().default(""),
  decisionPending: boolean("decision_pending").notNull().default(false),
  excludedMemberIds: text("excluded_member_ids").array().notNull().default(sql`ARRAY[]::text[]`),
  winnerEventId: varchar("winner_event_id").unique(),
  winnerMemberId: varchar("winner_member_id"),
  winnerDisplayName: text("winner_display_name"),
  wonAt: timestamp("won_at", { withTimezone: true }),
  winnerPrize: varchar("winner_prize", { length: 140 }),
  acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
});

export type LegacyFinale = typeof legacyFinales.$inferSelect;
export const insertLegacyFinaleSchema = createInsertSchema(legacyFinales);
