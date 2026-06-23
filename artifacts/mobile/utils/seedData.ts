import { GlucoseReading, Medication, MedicationLog, JournalEntry, AppNotification, UserProfile } from '@/types';
import { generateId } from '@/utils/storage';

export function generateSeedProfile(): UserProfile {
  return {
    id: generateId(),
    name: 'Alex Johnson',
    email: 'alex@example.com',
    password: 'password123',
    age: 34,
    weight: 75,
    height: 175,
    diabetesType: 'type2',
    targetMin: 70,
    targetMax: 180,
    insulinType: 'Rapid-acting (Humalog)',
    emergencyContactName: 'Sarah Johnson',
    emergencyContactPhone: '+1-555-0123',
  };
}

export function generateSeedGlucoseReadings(): GlucoseReading[] {
  const readings: GlucoseReading[] = [];
  const timings: GlucoseReading['timing'][] = ['fasting', 'before_meal', 'after_meal', 'bedtime'];
  const now = new Date();

  for (let day = 30; day >= 0; day--) {
    const date = new Date(now);
    date.setDate(date.getDate() - day);

    const dailyReadings = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < dailyReadings; i++) {
      const hour = [7, 12, 18, 21][i % 4] + Math.floor(Math.random() * 2);
      date.setHours(hour, Math.floor(Math.random() * 60), 0, 0);

      const baseGlucose = 120 + (Math.random() - 0.4) * 80;
      const timing = timings[i % 4];
      const afterMealBump = timing === 'after_meal' ? 30 + Math.random() * 40 : 0;
      const fastingDip = timing === 'fasting' ? -10 - Math.random() * 20 : 0;
      const value = Math.round(Math.max(65, Math.min(280, baseGlucose + afterMealBump + fastingDip)));

      readings.push({
        id: generateId(),
        value,
        timestamp: new Date(date).toISOString(),
        timing,
        insulinDose: Math.random() > 0.6 ? Math.round(2 + Math.random() * 8) : undefined,
        carbs: Math.random() > 0.3 ? Math.round(20 + Math.random() * 60) : undefined,
        exerciseMinutes: Math.random() > 0.6 ? Math.round(15 + Math.random() * 45) : undefined,
        sleepHours: timing === 'fasting' ? Math.round(5 + Math.random() * 3) : undefined,
        stressLevel: Math.random() > 0.5 ? Math.round(2 + Math.random() * 7) : undefined,
        notes: Math.random() > 0.8 ? 'Feeling good today' : undefined,
      });
    }
  }

  return readings.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

export function generateSeedMedications(): Medication[] {
  return [
    {
      id: generateId(),
      name: 'Metformin',
      type: 'pill',
      dose: 500,
      unit: 'mg',
      frequency: 'twice_daily',
      scheduledTimes: ['08:00', '20:00'],
      startDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      color: '#2563EB',
      isActive: true,
      notes: 'Take with food',
    },
    {
      id: generateId(),
      name: 'Lisinopril',
      type: 'pill',
      dose: 10,
      unit: 'mg',
      frequency: 'daily',
      scheduledTimes: ['08:00'],
      startDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      color: '#10B981',
      isActive: true,
    },
    {
      id: generateId(),
      name: 'Humalog',
      type: 'insulin',
      dose: 6,
      unit: 'units',
      frequency: 'three_times_daily',
      scheduledTimes: ['07:30', '12:30', '18:30'],
      startDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      color: '#14B8A6',
      isActive: true,
      notes: 'Rapid-acting insulin before meals',
    },
  ];
}

export function generateSeedMedicationLogs(medications: Medication[]): MedicationLog[] {
  const logs: MedicationLog[] = [];
  const today = new Date().toISOString().split('T')[0];

  for (let day = 7; day >= 1; day--) {
    const date = new Date();
    date.setDate(date.getDate() - day);
    const dateStr = date.toISOString().split('T')[0];

    for (const med of medications) {
      for (const time of med.scheduledTimes) {
        const taken = Math.random() > 0.15;
        logs.push({
          id: generateId(),
          medicationId: med.id,
          date: dateStr,
          scheduledTime: time,
          takenAt: taken ? `${dateStr}T${time}:00.000Z` : undefined,
          status: taken ? 'taken' : 'missed',
        });
      }
    }
  }

  for (const med of medications) {
    for (const time of med.scheduledTimes) {
      const [hour] = time.split(':').map(Number);
      const nowHour = new Date().getHours();
      const status: MedicationLog['status'] = nowHour > hour + 1 ? 'taken' : nowHour > hour ? 'upcoming' : 'upcoming';
      logs.push({
        id: generateId(),
        medicationId: med.id,
        date: today,
        scheduledTime: time,
        takenAt: status === 'taken' ? `${today}T${time}:00.000Z` : undefined,
        status,
      });
    }
  }

  return logs;
}

export function generateSeedJournalEntries(): JournalEntry[] {
  const moods: JournalEntry['mood'][] = ['happy', 'neutral', 'sad', 'exhausted', 'angry'];
  const symptomOptions = ['Dizziness', 'Fatigue', 'Headache', 'Sweating', 'Blurred Vision', 'Trembling', 'Hunger', 'Nausea'];
  const entries: JournalEntry[] = [];
  const now = new Date();

  const texts = [
    'Feeling pretty good today. Had a healthy breakfast and went for a walk.',
    'Woke up with a headache and feeling a bit dizzy. Glucose was a bit low this morning.',
    'Stressful day at work. Skipped lunch which probably caused the afternoon spike.',
    'Great workout today! Glucose stayed stable throughout the day.',
    'Feeling fatigued and nauseous. Might be related to the new medication.',
    'Had a big dinner with family. Need to be more careful with carbs.',
    'Glucose was a bit higher than usual this morning despite fasting.',
  ];

  for (let i = 0; i < 10; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - i * 3);
    const symptoms = symptomOptions.filter(() => Math.random() > 0.6).slice(0, 3);
    const glucose = 80 + Math.round(Math.random() * 120);
    const mood = moods[Math.floor(Math.random() * moods.length)];

    entries.push({
      id: generateId(),
      timestamp: date.toISOString(),
      text: texts[i % texts.length],
      mood,
      symptoms,
      glucoseValue: glucose,
      aiCategory: glucose < 70 ? 'hypoglycemia' : glucose > 180 ? 'hyperglycemia' : 'general',
      aiExplanation: 'Analysis based on symptoms and glucose level.',
      aiSeverity: glucose < 55 || glucose > 250 ? 'high' : glucose < 70 || glucose > 180 ? 'medium' : 'low',
    });
  }

  return entries.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function generateSeedNotifications(): AppNotification[] {
  const now = new Date();
  const notifications: AppNotification[] = [
    {
      id: generateId(),
      type: 'ai_recommendation',
      title: 'AI Insight',
      message: 'Based on your data, a 30-min walk after dinner may improve your TIR by ~12%.',
      timestamp: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
      read: false,
    },
    {
      id: generateId(),
      type: 'daily_summary',
      title: 'Daily Summary',
      message: "Yesterday's avg: 128 mg/dL, TIR: 78%. Great work!",
      timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
      read: false,
    },
    {
      id: generateId(),
      type: 'medication',
      title: 'Medication Reminder',
      message: 'Time to take Metformin 500mg',
      timestamp: new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString(),
      read: true,
    },
    {
      id: generateId(),
      type: 'high_alert',
      title: 'High Glucose Alert',
      message: 'Your glucose was 210 mg/dL. Consider drinking water and a short walk.',
      timestamp: new Date(now.getTime() - 8 * 60 * 60 * 1000).toISOString(),
      read: true,
    },
  ];
  return notifications;
}
