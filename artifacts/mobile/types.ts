export interface GlucoseReading {
  id: string;
  value: number;
  timestamp: string;
  timing: 'before_meal' | 'after_meal' | 'fasting' | 'bedtime';
  insulinDose?: number;
  carbs?: number;
  exerciseMinutes?: number;
  sleepHours?: number;
  stressLevel?: number;
  notes?: string;
}

export interface Medication {
  id: string;
  name: string;
  type: 'pill' | 'injection' | 'insulin';
  dose: number;
  unit: string;
  frequency: 'daily' | 'twice_daily' | 'three_times_daily' | 'weekly';
  scheduledTimes: string[];
  startDate: string;
  endDate?: string;
  notes?: string;
  color: string;
  isActive: boolean;
}

export interface MedicationLog {
  id: string;
  medicationId: string;
  date: string;
  scheduledTime: string;
  takenAt?: string;
  status: 'taken' | 'missed' | 'upcoming';
}

export interface JournalEntry {
  id: string;
  timestamp: string;
  text: string;
  mood: 'happy' | 'neutral' | 'sad' | 'exhausted' | 'angry';
  symptoms: string[];
  glucoseValue?: number;
  aiCategory?: 'hypoglycemia' | 'hyperglycemia' | 'general' | 'medication';
  aiExplanation?: string;
  aiSeverity?: 'low' | 'medium' | 'high';
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  password?: string;
  age?: number;
  weight?: number;
  height?: number;
  diabetesType: 'type1' | 'type2' | 'gestational';
  targetMin: number;
  targetMax: number;
  insulinType?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
}

export interface AppNotification {
  id: string;
  type: 'medication' | 'glucose_check' | 'low_alert' | 'critical_low' | 'high_alert' | 'daily_summary' | 'ai_recommendation';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface TimelineEvent {
  id: string;
  type: 'glucose' | 'medication' | 'meal' | 'journal' | 'alert' | 'insulin';
  timestamp: string;
  title: string;
  subtitle?: string;
  value?: string;
  severity?: 'normal' | 'warning' | 'danger';
}

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface RiskFactor {
  factor: string;
  value: string;
  impactDirection: 'up' | 'down';
  riskContribution: number;
  label: string;
}

export interface RiskAssessment {
  type: 'hypoglycemia' | 'hyperglycemia';
  level: RiskLevel;
  factors: RiskFactor[];
  recommendation: string;
}

export interface Meal {
  id: string;
  timestamp: string;
  type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  name: string;
  carbs: number;
  protein?: number;
  fat?: number;
  calories?: number;
  notes?: string;
  linkedGlucoseReadingId?: string;
}

export type GoalType = 'tir' | 'glucose_readings' | 'medication_adherence' | 'exercise' | 'hba1c';

export interface Goal {
  id: string;
  type: GoalType;
  title: string;
  target: number;
  unit: string;
  period: 'daily' | 'weekly';
  isActive: boolean;
  createdAt: string;
}

export interface QoLEntry {
  id: string;
  timestamp: string;
  date: string;
  mood: number;
  energy: number;
  stress: number;
  sleepQuality: number;
  notes?: string;
}
