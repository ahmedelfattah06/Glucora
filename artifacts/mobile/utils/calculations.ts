import { GlucoseReading, MedicationLog, Medication, RiskAssessment, RiskFactor } from '@/types';

export function calculateHbA1c(readings: GlucoseReading[], days = 90): number {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const recent = readings.filter(r => new Date(r.timestamp) >= cutoff);
  if (recent.length === 0) return 0;
  const avg = recent.reduce((sum, r) => sum + r.value, 0) / recent.length;
  return Math.round(((avg + 46.7) / 28.7) * 10) / 10;
}

export function calculateAverage(readings: GlucoseReading[], days = 7): number {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const recent = readings.filter(r => new Date(r.timestamp) >= cutoff);
  if (recent.length === 0) return 0;
  return Math.round(recent.reduce((sum, r) => sum + r.value, 0) / recent.length);
}

export function calculateTodayAverage(readings: GlucoseReading[]): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayReadings = readings.filter(r => new Date(r.timestamp) >= today);
  if (todayReadings.length === 0) return 0;
  return Math.round(todayReadings.reduce((sum, r) => sum + r.value, 0) / todayReadings.length);
}

export interface TIRResult {
  inRange: number;
  low: number;
  veryLow: number;
  high: number;
  veryHigh: number;
}

export function calculateTIR(readings: GlucoseReading[], days = 14, targetMin = 70, targetMax = 180): TIRResult {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const recent = readings.filter(r => new Date(r.timestamp) >= cutoff);
  if (recent.length === 0) return { inRange: 0, low: 0, veryLow: 0, high: 0, veryHigh: 0 };
  const total = recent.length;
  const inRange = recent.filter(r => r.value >= targetMin && r.value <= targetMax).length;
  const low = recent.filter(r => r.value >= 54 && r.value < targetMin).length;
  const veryLow = recent.filter(r => r.value < 54).length;
  const high = recent.filter(r => r.value > targetMax && r.value <= 250).length;
  const veryHigh = recent.filter(r => r.value > 250).length;
  return {
    inRange: Math.round((inRange / total) * 100),
    low: Math.round((low / total) * 100),
    veryLow: Math.round((veryLow / total) * 100),
    high: Math.round((high / total) * 100),
    veryHigh: Math.round((veryHigh / total) * 100),
  };
}

export function calculateAdherence(medications: Medication[], logs: MedicationLog[]): number {
  const today = new Date().toISOString().split('T')[0];
  const todayLogs = logs.filter(l => l.date === today);
  const totalScheduled = medications
    .filter(m => m.isActive)
    .reduce((sum, m) => sum + m.scheduledTimes.length, 0);
  if (totalScheduled === 0) return 100;
  const taken = todayLogs.filter(l => l.status === 'taken').length;
  return Math.round((taken / totalScheduled) * 100);
}

export function getGlucoseStatus(value: number, targetMin = 70, targetMax = 180): 'normal' | 'low' | 'very_low' | 'high' | 'very_high' {
  if (value < 55) return 'very_low';
  if (value < targetMin) return 'low';
  if (value > 250) return 'very_high';
  if (value > targetMax) return 'high';
  return 'normal';
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'very_low': return '#EF4444';
    case 'low': return '#F59E0B';
    case 'normal': return '#10B981';
    case 'high': return '#F97316';
    case 'very_high': return '#DC2626';
    default: return '#6B7280';
  }
}

export function assessRisk(
  lastReading: GlucoseReading | undefined,
  recentReadings: GlucoseReading[]
): { hypo: RiskAssessment; hyper: RiskAssessment } {
  const glucose = lastReading?.value ?? 120;
  const exercise = lastReading?.exerciseMinutes ?? 0;
  const insulin = lastReading?.insulinDose ?? 0;
  const sleep = lastReading?.sleepHours ?? 7;
  const stress = lastReading?.stressLevel ?? 5;
  const carbs = lastReading?.carbs ?? 0;

  const hypoFactors: RiskFactor[] = [
    {
      factor: 'Current Glucose',
      value: `${glucose} mg/dL`,
      impactDirection: glucose < 90 ? 'up' : 'down',
      riskContribution: glucose < 70 ? 90 : glucose < 90 ? 60 : glucose < 120 ? 30 : 10,
      label: glucose < 90 ? 'Low — raises risk' : 'Normal — lowers risk',
    },
    {
      factor: 'Recent Exercise',
      value: `${exercise} min`,
      impactDirection: exercise > 30 ? 'up' : 'down',
      riskContribution: exercise > 60 ? 70 : exercise > 30 ? 40 : 10,
      label: exercise > 30 ? 'Increases insulin sensitivity' : 'Minimal impact',
    },
    {
      factor: 'Insulin Dose',
      value: `${insulin} units`,
      impactDirection: insulin > 4 ? 'up' : 'down',
      riskContribution: insulin > 8 ? 80 : insulin > 4 ? 50 : 10,
      label: insulin > 4 ? 'Recent high dose raises risk' : 'Low dose impact',
    },
    {
      factor: 'Sleep Quality',
      value: `${sleep} hours`,
      impactDirection: sleep < 6 ? 'up' : 'down',
      riskContribution: sleep < 5 ? 50 : sleep < 6 ? 30 : 10,
      label: sleep < 6 ? 'Poor sleep reduces glucose stability' : 'Good sleep',
    },
  ];

  const hypoScore = hypoFactors.reduce((sum, f) => sum + f.riskContribution, 0) / hypoFactors.length;
  const hypoLevel: RiskAssessment['level'] = hypoScore > 65 ? 'high' : hypoScore > 45 ? 'medium' : 'low';

  const hyperFactors: RiskFactor[] = [
    {
      factor: 'Current Glucose',
      value: `${glucose} mg/dL`,
      impactDirection: glucose > 150 ? 'up' : 'down',
      riskContribution: glucose > 200 ? 90 : glucose > 150 ? 60 : glucose > 130 ? 30 : 10,
      label: glucose > 150 ? 'Elevated — raises risk' : 'Normal — lowers risk',
    },
    {
      factor: 'Carbohydrates',
      value: `${carbs}g`,
      impactDirection: carbs > 45 ? 'up' : 'down',
      riskContribution: carbs > 80 ? 80 : carbs > 45 ? 50 : carbs > 20 ? 20 : 5,
      label: carbs > 45 ? 'High carb meal raises glucose' : 'Low carb impact',
    },
    {
      factor: 'Stress Level',
      value: `${stress}/10`,
      impactDirection: stress > 6 ? 'up' : 'down',
      riskContribution: stress > 7 ? 60 : stress > 5 ? 35 : 10,
      label: stress > 6 ? 'High stress elevates cortisol' : 'Minimal stress impact',
    },
    {
      factor: 'Sleep Quality',
      value: `${sleep} hours`,
      impactDirection: sleep < 6 ? 'up' : 'down',
      riskContribution: sleep < 5 ? 50 : sleep < 6 ? 30 : 10,
      label: sleep < 6 ? 'Poor sleep worsens insulin resistance' : 'Good sleep',
    },
  ];

  const hyperScore = hyperFactors.reduce((sum, f) => sum + f.riskContribution, 0) / hyperFactors.length;
  const hyperLevel: RiskAssessment['level'] = hyperScore > 65 ? 'high' : hyperScore > 45 ? 'medium' : 'low';

  return {
    hypo: {
      type: 'hypoglycemia',
      level: hypoLevel,
      factors: hypoFactors,
      recommendation: hypoLevel === 'high'
        ? 'Consider eating 15g fast-acting carbs now'
        : hypoLevel === 'medium'
        ? 'Monitor glucose closely and have a snack ready'
        : 'Continue current management',
    },
    hyper: {
      type: 'hyperglycemia',
      level: hyperLevel,
      factors: hyperFactors,
      recommendation: hyperLevel === 'high'
        ? 'Check ketones and consider consulting your doctor'
        : hyperLevel === 'medium'
        ? 'Drink water and consider a light walk'
        : 'Continue monitoring as planned',
    },
  };
}

export function predictGlucose(lastReading: GlucoseReading): { h1: number; h2: number; h4: number; confidence: number } {
  const base = lastReading.value;
  const carbs = lastReading.carbs ?? 0;
  const insulin = lastReading.insulinDose ?? 0;
  const exercise = lastReading.exerciseMinutes ?? 0;

  const carbEffect = carbs * 3;
  const insulinEffect = insulin * -25;
  const exerciseEffect = exercise > 30 ? -20 : exercise > 15 ? -10 : 0;

  const h1 = Math.round(base + carbEffect * 0.6 + insulinEffect * 0.4 + exerciseEffect * 0.2);
  const h2 = Math.round(base + carbEffect * 0.4 + insulinEffect * 0.7 + exerciseEffect * 0.5);
  const h4 = Math.round(base + carbEffect * 0.1 + insulinEffect * 0.9 + exerciseEffect * 0.8);

  const confidence = Math.min(95, 70 + Math.random() * 20);

  return {
    h1: Math.max(40, Math.min(400, h1)),
    h2: Math.max(40, Math.min(400, h2)),
    h4: Math.max(40, Math.min(400, h4)),
    confidence: Math.round(confidence),
  };
}

export function simulateGlucose(
  currentGlucose: number,
  carbs: number,
): number[] {
  const points: number[] = [currentGlucose];
  const carbEffect = carbs * 2.5;
  for (let i = 1; i <= 12; i++) {
    const t = i / 12;
    const rise = carbEffect * Math.sin(Math.PI * t * 0.8) * (1 - t * 0.3);
    points.push(Math.round(Math.max(40, Math.min(400, currentGlucose + rise))));
  }
  return points;
}

export function analyzeSymptoms(
  text: string,
  symptoms: string[],
  glucose: number
): { category: JournalEntry['aiCategory']; explanation: string; severity: JournalEntry['aiSeverity'] } {
  const hypoSymptoms = ['sweating', 'trembling', 'dizziness', 'hunger', 'confusion'];
  const hyperSymptoms = ['fatigue', 'blurred vision', 'nausea', 'headache'];
  const medSymptoms = ['nausea', 'stomach', 'dizzy'];

  const lowerText = text.toLowerCase();
  const allSymptoms = [...symptoms.map(s => s.toLowerCase()), lowerText];

  const hypoCount = hypoSymptoms.filter(s => allSymptoms.some(a => a.includes(s))).length;
  const hyperCount = hyperSymptoms.filter(s => allSymptoms.some(a => a.includes(s))).length;
  const medCount = medSymptoms.filter(s => allSymptoms.some(a => a.includes(s))).length;

  if (glucose < 70 || hypoCount >= 2) {
    return {
      category: 'hypoglycemia',
      explanation: 'Your symptoms and glucose level suggest a hypoglycemic episode. Symptoms like dizziness, sweating, and trembling are common signs of low blood sugar.',
      severity: glucose < 55 ? 'high' : 'medium',
    };
  }
  if (glucose > 180 || hyperCount >= 2) {
    return {
      category: 'hyperglycemia',
      explanation: 'Your symptoms may be related to elevated blood sugar. Fatigue, blurred vision, and headaches can occur when glucose is high.',
      severity: glucose > 250 ? 'high' : 'medium',
    };
  }
  if (medCount >= 1) {
    return {
      category: 'medication',
      explanation: 'Some symptoms may be related to medication side effects. Nausea and digestive issues are common with certain diabetes medications.',
      severity: 'low',
    };
  }
  return {
    category: 'general',
    explanation: 'Your symptoms appear to be general in nature and may not be directly related to blood sugar levels. Consider rest and hydration.',
    severity: 'low',
  };
}

import type { JournalEntry } from '@/types';
