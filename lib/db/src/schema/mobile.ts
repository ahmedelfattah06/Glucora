import { pgTable, serial, text, integer, real, boolean, timestamp } from 'drizzle-orm/pg-core';
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod/v4';

export const supabaseProfilesTable = pgTable('profiles', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  diabetesType: text('diabetes_type').notNull(),
  targetMin: integer('target_min').notNull().default(70),
  targetMax: integer('target_max').notNull().default(180),
  age: integer('age'),
  weight: real('weight'),
  height: real('height'),
  insulinType: text('insulin_type'),
  emergencyContactName: text('emergency_contact_name'),
  emergencyContactPhone: text('emergency_contact_phone'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mobileGlucoseReadingsTable = pgTable('mobile_glucose_readings', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  value: real('value').notNull(),
  timing: text('timing').notNull(),
  insulinDose: real('insulin_dose'),
  carbs: real('carbs'),
  exerciseMinutes: integer('exercise_minutes'),
  sleepHours: real('sleep_hours'),
  stressLevel: integer('stress_level'),
  notes: text('notes'),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
});

export const mobileMedicationsTable = pgTable('mobile_medications', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  dose: real('dose').notNull(),
  unit: text('unit').notNull(),
  frequency: text('frequency').notNull(),
  scheduledTimes: text('scheduled_times').array().notNull().default([]),
  startDate: timestamp('start_date').defaultNow().notNull(),
  endDate: timestamp('end_date'),
  notes: text('notes'),
  color: text('color').notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

export const mobileMedicationLogsTable = pgTable('mobile_medication_logs', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  medicationId: integer('medication_id').notNull(),
  date: text('date').notNull(),
  scheduledTime: text('scheduled_time').notNull(),
  takenAt: timestamp('taken_at'),
  status: text('status').notNull().default('upcoming'),
});

export const mobileJournalEntriesTable = pgTable('mobile_journal_entries', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
  text: text('text').notNull(),
  mood: text('mood').notNull(),
  symptoms: text('symptoms').array().notNull().default([]),
  glucoseValue: real('glucose_value'),
  aiCategory: text('ai_category'),
  aiExplanation: text('ai_explanation'),
  aiSeverity: text('ai_severity'),
});

export const mobileNotificationsTable = pgTable('mobile_notifications', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  type: text('type').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
  read: boolean('read').notNull().default(false),
});

export const mobileMealsTable = pgTable('mobile_meals', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
  type: text('type').notNull(),
  name: text('name').notNull(),
  carbs: real('carbs').notNull(),
  protein: real('protein'),
  fat: real('fat'),
  calories: real('calories'),
  notes: text('notes'),
  linkedGlucoseReadingId: integer('linked_glucose_reading_id'),
});

export const mobileGoalsTable = pgTable('mobile_goals', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  type: text('type').notNull(),
  title: text('title').notNull(),
  target: real('target').notNull(),
  unit: text('unit').notNull(),
  period: text('period').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mobileQoLEntriesTable = pgTable('mobile_qol_entries', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
  date: text('date').notNull(),
  mood: integer('mood').notNull(),
  energy: integer('energy').notNull(),
  stress: integer('stress').notNull(),
  sleepQuality: integer('sleep_quality').notNull(),
  notes: text('notes'),
});

export const insertSupabaseProfileSchema = createInsertSchema(supabaseProfilesTable).omit({ createdAt: true });
export const insertMobileGlucoseSchema = createInsertSchema(mobileGlucoseReadingsTable).omit({ id: true });
export const insertMobileMedicationSchema = createInsertSchema(mobileMedicationsTable).omit({ id: true });
export const insertMobileMedicationLogSchema = createInsertSchema(mobileMedicationLogsTable).omit({ id: true });
export const insertMobileJournalSchema = createInsertSchema(mobileJournalEntriesTable).omit({ id: true });
export const insertMobileNotificationSchema = createInsertSchema(mobileNotificationsTable).omit({ id: true });
export const insertMobileMealSchema = createInsertSchema(mobileMealsTable).omit({ id: true });
export const insertMobileGoalSchema = createInsertSchema(mobileGoalsTable).omit({ id: true });
export const insertMobileQoLSchema = createInsertSchema(mobileQoLEntriesTable).omit({ id: true });

export type SupabaseProfile = z.infer<typeof insertSupabaseProfileSchema>;
export type MobileGlucoseReading = typeof mobileGlucoseReadingsTable.$inferSelect;
export type MobileMedication = typeof mobileMedicationsTable.$inferSelect;
export type MobileMedicationLog = typeof mobileMedicationLogsTable.$inferSelect;
export type MobileJournalEntry = typeof mobileJournalEntriesTable.$inferSelect;
export type MobileNotification = typeof mobileNotificationsTable.$inferSelect;
export type MobileMeal = typeof mobileMealsTable.$inferSelect;
export type MobileGoal = typeof mobileGoalsTable.$inferSelect;
export type MobileQoLEntry = typeof mobileQoLEntriesTable.$inferSelect;
