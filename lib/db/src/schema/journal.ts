import { pgTable, serial, integer, real, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const journalEntriesTable = pgTable("journal_entries", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  mood: integer("mood"),
  energy: integer("energy"),
  stress: integer("stress"),
  sleepHours: real("sleep_hours"),
  exerciseMinutes: integer("exercise_minutes"),
  symptoms: text("symptoms").array(),
  notes: text("notes"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const insertJournalSchema = createInsertSchema(journalEntriesTable).omit({ id: true });
export type InsertJournal = z.infer<typeof insertJournalSchema>;
export type JournalEntry = typeof journalEntriesTable.$inferSelect;
