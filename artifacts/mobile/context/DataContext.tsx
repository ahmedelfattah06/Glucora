import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { GlucoseReading, Medication, MedicationLog, JournalEntry, AppNotification, Meal, Goal, QoLEntry } from '@/types';
import { supabase } from '../utils/supabase';
import { useAuth } from '@/context/AuthContext';

interface DataContextValue {
  glucoseReadings: GlucoseReading[];
  medications: Medication[];
  medicationLogs: MedicationLog[];
  journalEntries: JournalEntry[];
  notifications: AppNotification[];
  meals: Meal[];
  goals: Goal[];
  qolEntries: QoLEntry[];
  isLoading: boolean;
  addGlucoseReading: (reading: Omit<GlucoseReading, 'id'>) => Promise<void>;
  addMedication: (med: Omit<Medication, 'id'>) => Promise<void>;
  updateMedication: (id: string, updates: Partial<Medication>) => Promise<void>;
  deleteMedication: (id: string) => Promise<void>;
  markMedicationTaken: (medId: string, date: string, scheduledTime: string) => Promise<void>;
  addJournalEntry: (entry: Omit<JournalEntry, 'id'>) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  addNotification: (n: Omit<AppNotification, 'id'>) => Promise<void>;
  addMeal: (meal: Omit<Meal, 'id'>) => Promise<void>;
  deleteMeal: (id: string) => Promise<void>;
  addGoal: (goal: Omit<Goal, 'id'>) => Promise<void>;
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  addQoLEntry: (entry: Omit<QoLEntry, 'id'>) => Promise<void>;
  unreadCount: number;
}

const DataContext = createContext<DataContextValue | null>(null);

function mapGlucoseReading(row: any): GlucoseReading {
  return {
    id: row.id,
    value: row.value,
    timestamp: row.timestamp,
    timing: row.timing,
    insulinDose: row.insulin_dose ?? undefined,
    carbs: row.carbs ?? undefined,
    exerciseMinutes: row.exercise_minutes ?? undefined,
    sleepHours: row.sleep_hours ?? undefined,
    stressLevel: row.stress_level ?? undefined,
    notes: row.notes ?? undefined,
  };
}

function mapMedication(row: any): Medication {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    dose: row.dose,
    unit: row.unit,
    frequency: row.frequency,
    scheduledTimes: row.scheduled_times ?? [],
    startDate: row.start_date,
    endDate: row.end_date ?? undefined,
    notes: row.notes ?? undefined,
    color: row.color,
    isActive: row.is_active,
  };
}

function mapMedicationLog(row: any): MedicationLog {
  return {
    id: row.id,
    medicationId: row.medication_id,
    date: row.date,
    scheduledTime: row.scheduled_time,
    takenAt: row.taken_at ?? undefined,
    status: row.status,
  };
}

function mapJournalEntry(row: any): JournalEntry {
  return {
    id: row.id,
    timestamp: row.timestamp,
    text: row.text,
    mood: row.mood,
    symptoms: row.symptoms ?? [],
    glucoseValue: row.glucose_value ?? undefined,
    aiCategory: row.ai_category ?? undefined,
    aiExplanation: row.ai_explanation ?? undefined,
    aiSeverity: row.ai_severity ?? undefined,
  };
}

function mapNotification(row: any): AppNotification {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    message: row.message,
    timestamp: row.timestamp,
    read: row.read,
  };
}

function mapMeal(row: any): Meal {
  return {
    id: row.id,
    timestamp: row.timestamp,
    type: row.type,
    name: row.name,
    carbs: row.carbs,
    protein: row.protein ?? undefined,
    fat: row.fat ?? undefined,
    calories: row.calories ?? undefined,
    notes: row.notes ?? undefined,
    linkedGlucoseReadingId: row.linked_glucose_reading_id ?? undefined,
  };
}

function mapGoal(row: any): Goal {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    target: row.target,
    unit: row.unit,
    period: row.period,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

function mapQoLEntry(row: any): QoLEntry {
  return {
    id: row.id,
    timestamp: row.timestamp,
    date: row.date,
    mood: row.mood,
    energy: row.energy,
    stress: row.stress,
    sleepQuality: row.sleep_quality,
    notes: row.notes ?? undefined,
  };
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [glucoseReadings, setGlucoseReadings] = useState<GlucoseReading[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [medicationLogs, setMedicationLogs] = useState<MedicationLog[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [qolEntries, setQolEntries] = useState<QoLEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (authLoading) return;
      if (!isAuthenticated || !user?.id) {
        setGlucoseReadings([]);
        setMedications([]);
        setMedicationLogs([]);
        setJournalEntries([]);
        setNotifications([]);
        setMeals([]);
        setGoals([]);
        setQolEntries([]);
        setIsLoading(false);
        return;
      }

      const [glucoseData, medsData, logsData, journalData, notificationsData, mealsData, goalsData, qolData] = await Promise.all([
        supabase.from('mobile_glucose_readings').select('*').eq('user_id', user.id).order('timestamp', { ascending: true }),
        supabase.from('mobile_medications').select('*').eq('user_id', user.id).order('name', { ascending: true }),
        supabase.from('mobile_medication_logs').select('*').eq('user_id', user.id).order('date', { ascending: true }),
        supabase.from('mobile_journal_entries').select('*').eq('user_id', user.id).order('timestamp', { ascending: false }),
        supabase.from('mobile_notifications').select('*').eq('user_id', user.id).order('timestamp', { ascending: false }),
        supabase.from('mobile_meals').select('*').eq('user_id', user.id).order('timestamp', { ascending: false }),
        supabase.from('mobile_goals').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('mobile_qol_entries').select('*').eq('user_id', user.id).order('timestamp', { ascending: false }),
      ]);

      if (glucoseData.error || medsData.error || logsData.error || journalData.error || notificationsData.error || mealsData.error || goalsData.error || qolData.error) {
        console.error('Supabase load error', glucoseData.error?.message, medsData.error?.message, logsData.error?.message, journalData.error?.message, notificationsData.error?.message, mealsData.error?.message, goalsData.error?.message, qolData.error?.message);
      }

      setGlucoseReadings((glucoseData.data ?? []).map(mapGlucoseReading));
      setMedications((medsData.data ?? []).map(mapMedication));
      setMedicationLogs((logsData.data ?? []).map(mapMedicationLog));
      setJournalEntries((journalData.data ?? []).map(mapJournalEntry));
      setNotifications((notificationsData.data ?? []).map(mapNotification));
      setMeals((mealsData.data ?? []).map(mapMeal));
      setGoals((goalsData.data ?? []).map(mapGoal));
      setQolEntries((qolData.data ?? []).map(mapQoLEntry));
      setIsLoading(false);
    }

    load();
  }, [authLoading, isAuthenticated, user?.id]);

  const addGlucoseReading = useCallback(async (reading: Omit<GlucoseReading, 'id'>) => {
    if (!user?.id) return;
    const newRow = {
      user_id: user.id,
      value: reading.value,
      timestamp: reading.timestamp,
      timing: reading.timing,
      insulin_dose: reading.insulinDose ?? null,
      carbs: reading.carbs ?? null,
      exercise_minutes: reading.exerciseMinutes ?? null,
      sleep_hours: reading.sleepHours ?? null,
      stress_level: reading.stressLevel ?? null,
      notes: reading.notes ?? null,
    };
    const { data, error } = await supabase.from('mobile_glucose_readings').insert(newRow).select().single();
    if (error || !data) {
      console.error('Add glucose error', error?.message);
      return;
    }
    const mapped = mapGlucoseReading(data);
    setGlucoseReadings(prev => [...prev, mapped].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()));

    if (reading.value < 70) {
      await addNotification({
        type: reading.value < 55 ? 'critical_low' : 'low_alert',
        title: reading.value < 55 ? 'Critical Low Glucose' : 'Low Glucose Alert',
        message: reading.value < 55 ? `Severe hypoglycemia: ${reading.value} mg/dL. Act immediately.` : `Low glucose: ${reading.value} mg/dL. Consider 15g carbs.`,
        timestamp: new Date().toISOString(),
        read: false,
      });
    }
  }, [user?.id]);

  const addMedication = useCallback(async (med: Omit<Medication, 'id'>) => {
    if (!user?.id) return;
    const { data, error } = await supabase.from('mobile_medications').insert({
      user_id: user.id,
      name: med.name,
      type: med.type,
      dose: med.dose,
      unit: med.unit,
      frequency: med.frequency,
      scheduled_times: med.scheduledTimes,
      start_date: med.startDate,
      end_date: med.endDate ?? null,
      notes: med.notes ?? null,
      color: med.color,
      is_active: med.isActive,
    }).select().single();
    if (error || !data) { console.error('Add medication error', error?.message); return; }
    setMedications(prev => [...prev, mapMedication(data)]);
  }, [user?.id]);

  const updateMedication = useCallback(async (id: string, updates: Partial<Medication>) => {
    if (!user?.id) return;
    const payload: any = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.type !== undefined) payload.type = updates.type;
    if (updates.dose !== undefined) payload.dose = updates.dose;
    if (updates.unit !== undefined) payload.unit = updates.unit;
    if (updates.frequency !== undefined) payload.frequency = updates.frequency;
    if (updates.scheduledTimes !== undefined) payload.scheduled_times = updates.scheduledTimes;
    if (updates.startDate !== undefined) payload.start_date = updates.startDate;
    if (updates.endDate !== undefined) payload.end_date = updates.endDate;
    if (updates.notes !== undefined) payload.notes = updates.notes;
    if (updates.color !== undefined) payload.color = updates.color;
    if (updates.isActive !== undefined) payload.is_active = updates.isActive;

    const { data, error } = await supabase.from('mobile_medications').update(payload).eq('id', id).eq('user_id', user.id).select().single();
    if (error || !data) { console.error('Update medication error', error?.message); return; }
    setMedications(prev => prev.map(m => (m.id === id ? mapMedication(data) : m)));
  }, [user?.id]);

  const deleteMedication = useCallback(async (id: string) => {
    if (!user?.id) return;
    const { error } = await supabase.from('mobile_medications').delete().eq('id', id).eq('user_id', user.id);
    if (error) { console.error('Delete medication error', error?.message); return; }
    setMedications(prev => prev.filter(m => m.id !== id));
  }, [user?.id]);

  const markMedicationTaken = useCallback(async (medId: string, date: string, scheduledTime: string) => {
    if (!user?.id) return;
    const now = new Date().toISOString();
    const payload = {
      user_id: user.id,
      medication_id: medId,
      date,
      scheduled_time: scheduledTime,
      taken_at: now,
      status: 'taken',
    };
    const { data, error } = await supabase.from('mobile_medication_logs').upsert(payload, { onConflict: 'user_id,medication_id,date,scheduled_time' }).select().single();
    if (error || !data) { console.error('Mark medication taken error', error?.message); return; }
    setMedicationLogs(prev => {
      const updated = prev.some(l => l.id === data.id)
        ? prev.map(l => (l.id === data.id ? mapMedicationLog(data) : l))
        : [...prev, mapMedicationLog(data)];
      return updated;
    });
  }, [user?.id]);

  const addJournalEntry = useCallback(async (entry: Omit<JournalEntry, 'id'>) => {
    if (!user?.id) return;
    const { data, error } = await supabase.from('mobile_journal_entries').insert({
      user_id: user.id,
      timestamp: entry.timestamp,
      text: entry.text,
      mood: entry.mood,
      symptoms: entry.symptoms,
      glucose_value: entry.glucoseValue ?? null,
      ai_category: entry.aiCategory ?? null,
      ai_explanation: entry.aiExplanation ?? null,
      ai_severity: entry.aiSeverity ?? null,
    }).select().single();
    if (error || !data) { console.error('Add journal entry error', error?.message); return; }
    setJournalEntries(prev => [mapJournalEntry(data), ...prev]);
  }, [user?.id]);

  const markAllNotificationsRead = useCallback(async () => {
    if (!user?.id) return;
    const { error } = await supabase.from('mobile_notifications').update({ read: true }).eq('user_id', user.id);
    if (error) { console.error('Mark notifications read error', error?.message); return; }
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, [user?.id]);

  const addNotification = useCallback(async (n: Omit<AppNotification, 'id'>) => {
    if (!user?.id) return;
    const { data, error } = await supabase.from('mobile_notifications').insert({
      user_id: user.id,
      type: n.type,
      title: n.title,
      message: n.message,
      timestamp: n.timestamp,
      read: n.read,
    }).select().single();
    if (error || !data) { console.error('Add notification error', error?.message); return; }
    setNotifications(prev => [mapNotification(data), ...prev]);
  }, [user?.id]);

  const addMeal = useCallback(async (meal: Omit<Meal, 'id'>) => {
    if (!user?.id) return;
    const { data, error } = await supabase.from('mobile_meals').insert({
      user_id: user.id,
      timestamp: meal.timestamp,
      type: meal.type,
      name: meal.name,
      carbs: meal.carbs,
      protein: meal.protein ?? null,
      fat: meal.fat ?? null,
      calories: meal.calories ?? null,
      notes: meal.notes ?? null,
      linked_glucose_reading_id: meal.linkedGlucoseReadingId ?? null,
    }).select().single();
    if (error || !data) { console.error('Add meal error', error?.message); return; }
    setMeals(prev => [mapMeal(data), ...prev]);
  }, [user?.id]);

  const deleteMeal = useCallback(async (id: string) => {
    if (!user?.id) return;
    const { error } = await supabase.from('mobile_meals').delete().eq('id', id).eq('user_id', user.id);
    if (error) { console.error('Delete meal error', error?.message); return; }
    setMeals(prev => prev.filter(m => m.id !== id));
  }, [user?.id]);

  const addGoal = useCallback(async (goal: Omit<Goal, 'id'>) => {
    if (!user?.id) return;
    const { data, error } = await supabase.from('mobile_goals').insert({
      user_id: user.id,
      type: goal.type,
      title: goal.title,
      target: goal.target,
      unit: goal.unit,
      period: goal.period,
      is_active: goal.isActive,
    }).select().single();
    if (error || !data) { console.error('Add goal error', error?.message); return; }
    setGoals(prev => [mapGoal(data), ...prev]);
  }, [user?.id]);

  const updateGoal = useCallback(async (id: string, updates: Partial<Goal>) => {
    if (!user?.id) return;
    const payload: any = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.target !== undefined) payload.target = updates.target;
    if (updates.unit !== undefined) payload.unit = updates.unit;
    if (updates.period !== undefined) payload.period = updates.period;
    if (updates.isActive !== undefined) payload.is_active = updates.isActive;

    const { data, error } = await supabase.from('mobile_goals').update(payload).eq('id', id).eq('user_id', user.id).select().single();
    if (error || !data) { console.error('Update goal error', error?.message); return; }
    setGoals(prev => prev.map(g => (g.id === id ? mapGoal(data) : g)));
  }, [user?.id]);

  const deleteGoal = useCallback(async (id: string) => {
    if (!user?.id) return;
    const { error } = await supabase.from('mobile_goals').delete().eq('id', id).eq('user_id', user.id);
    if (error) { console.error('Delete goal error', error?.message); return; }
    setGoals(prev => prev.filter(g => g.id !== id));
  }, [user?.id]);

  const addQoLEntry = useCallback(async (entry: Omit<QoLEntry, 'id'>) => {
    if (!user?.id) return;
    const { data, error } = await supabase.from('mobile_qol_entries').insert({
      user_id: user.id,
      timestamp: entry.timestamp,
      date: entry.date,
      mood: entry.mood,
      energy: entry.energy,
      stress: entry.stress,
      sleep_quality: entry.sleepQuality,
      notes: entry.notes ?? null,
    }).select().single();
    if (error || !data) { console.error('Add QoL entry error', error?.message); return; }
    setQolEntries(prev => [mapQoLEntry(data), ...prev]);
  }, [user?.id]);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <DataContext.Provider value={{
      glucoseReadings, medications, medicationLogs, journalEntries, notifications,
      meals, goals, qolEntries, isLoading,
      addGlucoseReading, addMedication, updateMedication, deleteMedication,
      markMedicationTaken, addJournalEntry, markAllNotificationsRead, addNotification,
      addMeal, deleteMeal, addGoal, updateGoal, deleteGoal, addQoLEntry, unreadCount,
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
