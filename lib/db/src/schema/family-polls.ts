import { sql } from "drizzle-orm";
import { pgTable, varchar, text, boolean, timestamp, jsonb, index, primaryKey } from "drizzle-orm/pg-core";
import { families, familyMembers } from "./schema";
import { createInsertSchema } from "drizzle-zod";

export const familyPolls = pgTable("family_polls", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  familyName: varchar("family_name").notNull().references(() => families.familyName, { onDelete: "cascade" }),
  createdBy: varchar("created_by").references(() => familyMembers.id, { onDelete: "set null" }),
  question: text("question").notNull(),
  kind: varchar("kind", { length: 12 }).$type<"yes_no" | "custom">().notNull(),
  options: jsonb("options").$type<Array<{ id: string; label: string }>>().notNull(),
  resultsVisibility: varchar("results_visibility", { length: 16 }).$type<"immediate" | "after_close">().notNull(),
  parentsParticipate: boolean("parents_participate").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
}, table => [index("family_polls_family_created_idx").on(table.familyName, table.createdAt)]);

export const familyPollVotes = pgTable("family_poll_votes", {
  pollId: varchar("poll_id").notNull().references(() => familyPolls.id, { onDelete: "cascade" }),
  memberId: varchar("member_id").notNull().references(() => familyMembers.id, { onDelete: "cascade" }),
  optionId: varchar("option_id", { length: 64 }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, table => [primaryKey({ columns: [table.pollId, table.memberId] })]);

export type FamilyPoll = typeof familyPolls.$inferSelect;
export const insertFamilyPollSchema = createInsertSchema(familyPolls).omit({ id: true, createdAt: true, closedAt: true });
export const insertFamilyPollVoteSchema = createInsertSchema(familyPollVotes).omit({ updatedAt: true });
