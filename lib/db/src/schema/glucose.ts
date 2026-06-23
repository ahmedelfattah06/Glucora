import { pgTable, serial, integer, real, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const glucoseReadingsTable = pgTable("glucose_readings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  value: real("value").notNull(),
  unit: text("unit").notNull().default("mg/dL"),
  context: text("context").notNull().default("random"),
  notes: text("notes"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const insertGlucoseSchema = createInsertSchema(glucoseReadingsTable).omit({ id: true });
export type InsertGlucose = z.infer<typeof insertGlucoseSchema>;
export type GlucoseReading = typeof glucoseReadingsTable.$inferSelect;
