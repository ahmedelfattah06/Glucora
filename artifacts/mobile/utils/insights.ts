import { GlucoseReading, JournalEntry, MedicationLog, Medication, QoLEntry } from '@/types';
import { calculateTIR, calculateAdherence, calculateTodayAverage } from './calculations';

export interface Insight {
  id: string;
  title: string;
  explanation: string;
  confidence: number;
  action: string;
  icon: string;
  category: 'glucose' | 'sleep' | 'exercise' | 'meal' | 'symptom' | 'medication';
}

export interface EarlyWarning {
  id: string;
  type: 'hypo_risk' | 'hyper_risk' | 'sleep_risk' | 'pattern_risk';
  title: string;
  explanation: string;
  riskLevel: 'medium' | 'high';
  action: string;
}

export interface HealthScore {
  total: number;
  tir: number;
  adherence: number;
  sleep: number;
  exercise: number;
  symptomFree: number;
  label: 'Excellent' | 'Good' | 'Fair' | 'Needs Attention';
  labelAr: string;
  color: string;
}

export interface SymptomPattern {
  symptom: string;
  totalOccurrences: number;
  withLowGlucose: number;
  withHighGlucose: number;
  avgGlucoseWhenSymptom: number;
  correlation: 'low_glucose' | 'high_glucose' | 'general';
}

export interface CoachMessage {
  greeting: string;
  greetingAr: string;
  stats: { label: string; labelAr: string; value: string }[];
  recommendation: string;
  recommendationAr: string;
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

export function generateInsights(
  readings: GlucoseReading[],
  journalEntries: JournalEntry[],
  targetMin = 70,
  targetMax = 180,
): Insight[] {
  const insights: Insight[] = [];
  if (readings.length < 10) return [];

  const recent = readings.filter(r => new Date(r.timestamp) >= daysAgo(30));

  // 1. Time-of-day glucose patterns
  const byTiming: Record<string, number[]> = {};
  for (const r of recent) {
    if (!byTiming[r.timing]) byTiming[r.timing] = [];
    byTiming[r.timing].push(r.value);
  }
  const timingAvgs: { timing: string; avg: number }[] = Object.entries(byTiming).map(([t, vals]) => ({
    timing: t,
    avg: Math.round(vals.reduce((s, v) => s + v, 0) / vals.length),
  }));
  const peakTiming = timingAvgs.sort((a, b) => b.avg - a.avg)[0];
  if (peakTiming) {
    const label = peakTiming.timing.replace('_', ' ');
    insights.push({
      id: 'timing_peak',
      title: `Your glucose peaks ${label}`,
      explanation: `Your ${label} readings average ${peakTiming.avg} mg/dL — the highest of all meal timings in the last 30 days.`,
      confidence: 82,
      action: 'Consider smaller portions or a short walk during this time.',
      icon: 'time',
      category: 'glucose',
    });
  }

  // 2. Sleep effect on morning glucose
  const readingsWithSleep = recent.filter(r => r.sleepHours !== undefined && r.timing === 'fasting');
  if (readingsWithSleep.length >= 5) {
    const poorSleep = readingsWithSleep.filter(r => (r.sleepHours ?? 7) < 6);
    const goodSleep = readingsWithSleep.filter(r => (r.sleepHours ?? 7) >= 7);
    if (poorSleep.length >= 2 && goodSleep.length >= 2) {
      const poorAvg = Math.round(poorSleep.reduce((s, r) => s + r.value, 0) / poorSleep.length);
      const goodAvg = Math.round(goodSleep.reduce((s, r) => s + r.value, 0) / goodSleep.length);
      const diff = poorAvg - goodAvg;
      if (diff > 5) {
        insights.push({
          id: 'sleep_glucose',
          title: 'Poor sleep raises your morning glucose',
          explanation: `Sleep under 6 hours raises your fasting glucose by an average of ${diff} mg/dL compared to nights with 7+ hours.`,
          confidence: 88,
          action: 'Aim for 7–8 hours of sleep nightly to improve morning glucose control.',
          icon: 'moon',
          category: 'sleep',
        });
      }
    }
  }

  // 3. Exercise impact
  const withExercise = recent.filter(r => (r.exerciseMinutes ?? 0) >= 30);
  const withoutExercise = recent.filter(r => (r.exerciseMinutes ?? 0) < 15);
  if (withExercise.length >= 3 && withoutExercise.length >= 3) {
    const exAvg = Math.round(withExercise.reduce((s, r) => s + r.value, 0) / withExercise.length);
    const noExAvg = Math.round(withoutExercise.reduce((s, r) => s + r.value, 0) / withoutExercise.length);
    const diff = noExAvg - exAvg;
    if (diff > 5) {
      insights.push({
        id: 'exercise_effect',
        title: `Exercise lowers your glucose by ~${diff} mg/dL`,
        explanation: `Readings on days with 30+ minutes of exercise average ${exAvg} mg/dL vs ${noExAvg} mg/dL on non-exercise days.`,
        confidence: 91,
        action: 'Maintain your exercise routine — it is clearly helping your glucose control.',
        icon: 'fitness',
        category: 'exercise',
      });
    }
  }

  // 4. Low glucose timing patterns
  const lows = recent.filter(r => r.value < targetMin);
  if (lows.length >= 3) {
    const byHour: Record<number, number> = {};
    for (const r of lows) {
      const h = new Date(r.timestamp).getHours();
      byHour[h] = (byHour[h] ?? 0) + 1;
    }
    const sortedHours = Object.entries(byHour).sort((a, b) => b[1] - a[1]);
    const peakHour = parseInt(sortedHours[0][0], 10);
    const ampm = peakHour < 12 ? 'AM' : 'PM';
    const h12 = peakHour % 12 || 12;
    insights.push({
      id: 'low_timing',
      title: `Most lows occur around ${h12} ${ampm}`,
      explanation: `${lows.length} low glucose events detected in the last 30 days. The most common time is ${h12} ${ampm}.`,
      confidence: 76,
      action: `Have a small snack ready around ${h12} ${ampm}. Consider checking glucose at this time daily.`,
      icon: 'warning',
      category: 'glucose',
    });
  }

  // 5. High stress correlation
  const highStressReadings = recent.filter(r => (r.stressLevel ?? 0) >= 7);
  const normalStressReadings = recent.filter(r => (r.stressLevel ?? 5) <= 4);
  if (highStressReadings.length >= 3 && normalStressReadings.length >= 3) {
    const stressAvg = Math.round(highStressReadings.reduce((s, r) => s + r.value, 0) / highStressReadings.length);
    const normalAvg = Math.round(normalStressReadings.reduce((s, r) => s + r.value, 0) / normalStressReadings.length);
    if (stressAvg - normalAvg > 10) {
      insights.push({
        id: 'stress_glucose',
        title: 'High stress correlates with higher glucose',
        explanation: `On high-stress days (7+/10) your glucose averages ${stressAvg} mg/dL vs ${normalAvg} mg/dL on calmer days.`,
        confidence: 74,
        action: 'Practice deep breathing or a 10-min walk when stressed to reduce cortisol impact.',
        icon: 'heart',
        category: 'glucose',
      });
    }
  }

  // 6. After-meal spikes
  const afterMeal = recent.filter(r => r.timing === 'after_meal' && r.value > targetMax);
  if (afterMeal.length > 0) {
    const spikeRate = Math.round((afterMeal.length / recent.filter(r => r.timing === 'after_meal').length) * 100);
    if (spikeRate > 30) {
      insights.push({
        id: 'post_meal_spike',
        title: `${spikeRate}% of post-meal readings are above target`,
        explanation: `${afterMeal.length} post-meal readings exceeded ${targetMax} mg/dL in the last 30 days.`,
        confidence: 85,
        action: 'Try a 10–15 minute walk after meals to reduce post-meal spikes.',
        icon: 'restaurant',
        category: 'meal',
      });
    }
  }

  return insights.slice(0, 6);
}

export function generateEarlyWarnings(readings: GlucoseReading[], targetMin = 70): EarlyWarning[] {
  const warnings: EarlyWarning[] = [];
  if (readings.length === 0) return [];

  const sorted = [...readings].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  const last = sorted[0];
  const last3 = sorted.slice(0, 3);
  const now = new Date();
  const lastTime = new Date(last.timestamp);
  const minutesAgo = (now.getTime() - lastTime.getTime()) / 60000;

  // Only generate warnings if last reading is recent (< 3 hours)
  if (minutesAgo > 180) return [];

  // Hypo risk: trending down with current near target
  if (last3.length >= 2) {
    const isDown = last3[0].value < last3[1].value;
    const nearLow = last.value < targetMin + 30;
    const recentExercise = (last.exerciseMinutes ?? 0) >= 30;
    const recentInsulin = (last.insulinDose ?? 0) >= 4;

    if (nearLow && (isDown || recentExercise || recentInsulin)) {
      const riskLevel = last.value < targetMin + 15 ? 'high' : 'medium';
      warnings.push({
        id: 'hypo_risk',
        type: 'hypo_risk',
        title: 'Hypoglycemia Risk',
        explanation: `Your glucose is ${last.value} mg/dL and ${isDown ? 'trending down' : 'near the low threshold'}. ${recentExercise ? 'Recent exercise increases insulin sensitivity.' : ''} ${recentInsulin ? 'Recent insulin dose may still be active.' : ''}`.trim(),
        riskLevel,
        action: 'Have 15g of fast-acting carbs ready. Check your glucose again in 15 minutes.',
      });
    }
  }

  // Hyper risk: high reading with recent high-carb meal
  if (last.value > 180 && (last.carbs ?? 0) > 50) {
    warnings.push({
      id: 'hyper_risk',
      type: 'hyper_risk',
      title: 'Hyperglycemia Risk',
      explanation: `Your glucose is ${last.value} mg/dL after a ${last.carbs}g carb meal. It may continue to rise over the next hour.`,
      riskLevel: last.value > 220 ? 'high' : 'medium',
      action: 'Consider a 15-minute walk to help lower glucose naturally.',
    });
  }

  // Sleep risk: recent readings show poor sleep pattern
  const recentWithSleep = sorted.filter(r => r.sleepHours !== undefined).slice(0, 5);
  const avgSleep = recentWithSleep.length > 0
    ? recentWithSleep.reduce((s, r) => s + (r.sleepHours ?? 7), 0) / recentWithSleep.length
    : 7;
  if (avgSleep < 5.5 && recentWithSleep.length >= 2) {
    warnings.push({
      id: 'sleep_risk',
      type: 'sleep_risk',
      title: 'Sleep Deprivation Risk',
      explanation: `Your average sleep this week is ${avgSleep.toFixed(1)} hours. Poor sleep worsens insulin resistance and glucose control.`,
      riskLevel: 'medium',
      action: 'Prioritize 7–8 hours tonight. Avoid screens 1 hour before bed.',
    });
  }

  return warnings;
}

export function calculateHealthScore(
  readings: GlucoseReading[],
  medications: Medication[],
  medicationLogs: MedicationLog[],
  journalEntries: JournalEntry[],
  targetMin = 70,
  targetMax = 180,
): HealthScore {
  const tir = calculateTIR(readings, 7, targetMin, targetMax);
  const adherencePct = calculateAdherence(medications, medicationLogs);

  const recentReadings = readings.filter(r => new Date(r.timestamp) >= daysAgo(7));

  const readingsWithSleep = recentReadings.filter(r => r.sleepHours !== undefined);
  const avgSleep = readingsWithSleep.length > 0
    ? readingsWithSleep.reduce((s, r) => s + (r.sleepHours ?? 7), 0) / readingsWithSleep.length
    : 7;
  const sleepScore = Math.min(100, (avgSleep / 8) * 100);

  const exerciseDays = new Set(
    recentReadings
      .filter(r => (r.exerciseMinutes ?? 0) >= 20)
      .map(r => r.timestamp.split('T')[0])
  ).size;
  const exerciseScore = Math.min(100, (exerciseDays / 7) * 100);

  const recentEntries = journalEntries.filter(e => new Date(e.timestamp) >= daysAgo(7));
  const symptomsHigh = recentEntries.filter(e => e.aiSeverity === 'high').length;
  const symptomFreeScore = Math.max(0, 100 - symptomsHigh * 20);

  const tirScore = tir.inRange;
  const total = Math.round(
    tirScore * 0.40 +
    adherencePct * 0.25 +
    sleepScore * 0.15 +
    exerciseScore * 0.10 +
    symptomFreeScore * 0.10
  );

  let label: HealthScore['label'];
  let color: string;
  let labelAr: string;
  if (total >= 90) { label = 'Excellent'; color = '#10B981'; labelAr = 'ممتاز'; }
  else if (total >= 75) { label = 'Good'; color = '#2563EB'; labelAr = 'جيد'; }
  else if (total >= 60) { label = 'Fair'; color = '#F59E0B'; labelAr = 'مقبول'; }
  else { label = 'Needs Attention'; color = '#EF4444'; labelAr = 'يحتاج انتباهاً'; }

  return {
    total, tir: tirScore, adherence: adherencePct, sleep: Math.round(sleepScore),
    exercise: Math.round(exerciseScore), symptomFree: Math.round(symptomFreeScore),
    label, labelAr, color,
  };
}

export function analyzeSymptomPatterns(
  journalEntries: JournalEntry[],
  readings: GlucoseReading[],
  targetMin = 70,
  targetMax = 180,
): SymptomPattern[] {
  const symptomMap: Record<string, { readings: number[]; count: number }> = {};

  for (const entry of journalEntries) {
    for (const symptom of entry.symptoms) {
      if (!symptomMap[symptom]) symptomMap[symptom] = { readings: [], count: 0 };
      symptomMap[symptom].count++;

      if (entry.glucoseValue) {
        symptomMap[symptom].readings.push(entry.glucoseValue);
      } else {
        const nearby = readings
          .filter(r => Math.abs(new Date(r.timestamp).getTime() - new Date(entry.timestamp).getTime()) < 2 * 3600 * 1000)
          .slice(0, 1);
        if (nearby.length > 0) symptomMap[symptom].readings.push(nearby[0].value);
      }
    }
  }

  return Object.entries(symptomMap)
    .filter(([, v]) => v.count >= 2)
    .map(([symptom, data]) => {
      const avgGlucose = data.readings.length > 0
        ? Math.round(data.readings.reduce((s, v) => s + v, 0) / data.readings.length)
        : 120;
      const withLow = data.readings.filter(v => v < targetMin).length;
      const withHigh = data.readings.filter(v => v > targetMax).length;
      const correlation: SymptomPattern['correlation'] =
        withLow / Math.max(1, data.readings.length) > 0.5 ? 'low_glucose'
        : withHigh / Math.max(1, data.readings.length) > 0.5 ? 'high_glucose'
        : 'general';
      return { symptom, totalOccurrences: data.count, withLowGlucose: withLow, withHighGlucose: withHigh, avgGlucoseWhenSymptom: avgGlucose, correlation };
    })
    .sort((a, b) => b.totalOccurrences - a.totalOccurrences)
    .slice(0, 6);
}

export function generateCoachMessage(
  readings: GlucoseReading[],
  medications: Medication[],
  medicationLogs: MedicationLog[],
  name: string,
  lang: 'en' | 'ar',
): CoachMessage {
  const yesterday = daysAgo(1);
  const yesterdayReadings = readings.filter(r => {
    const d = new Date(r.timestamp);
    return d >= yesterday && d < new Date();
  });

  const avgYest = yesterdayReadings.length > 0
    ? Math.round(yesterdayReadings.reduce((s, r) => s + r.value, 0) / yesterdayReadings.length)
    : null;

  const tir7 = calculateTIR(readings, 7);
  const adherence = calculateAdherence(medications, medicationLogs);

  const h = new Date().getHours();
  const enGreeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const arGreeting = h < 12 ? 'صباح الخير' : h < 17 ? 'مساء النهار' : 'مساء الخير';

  const stats = [
    ...(avgYest ? [{ label: 'Yesterday avg', labelAr: 'متوسط أمس', value: `${avgYest} mg/dL` }] : []),
    { label: '7-day TIR', labelAr: 'الوقت في النطاق (7 أيام)', value: `${tir7.inRange}%` },
    { label: 'Adherence', labelAr: 'الالتزام الدوائي', value: `${adherence}%` },
  ];

  let recommendation = 'Keep logging your glucose to get better insights.';
  let recommendationAr = 'استمر في تسجيل مستوى الجلوكوز للحصول على رؤى أفضل.';

  if (avgYest && avgYest < 90) {
    recommendation = 'Your glucose was a bit low yesterday. Have a snack ready today, especially before exercise.';
    recommendationAr = 'كان مستوى الجلوكوز منخفضاً بعض الشيء أمس. احتفظ بوجبة خفيفة معك، خاصة قبل التمرين.';
  } else if (avgYest && avgYest > 160) {
    recommendation = 'Your glucose was elevated yesterday. Try a 20-minute walk after lunch today.';
    recommendationAr = 'كان مستوى الجلوكوز مرتفعاً أمس. جرب المشي 20 دقيقة بعد الغداء اليوم.';
  } else if (adherence < 80) {
    recommendation = 'You missed some medications recently. Set a reminder to improve adherence.';
    recommendationAr = 'فاتتك بعض الأدوية مؤخراً. ضع تذكيراً لتحسين الالتزام الدوائي.';
  } else if (tir7.inRange >= 70) {
    recommendation = `Excellent work! Your 7-day TIR is ${tir7.inRange}%. Keep it up with regular logging and medication.`;
    recommendationAr = `عمل رائع! الوقت في النطاق ${tir7.inRange}٪. استمر في التسجيل المنتظم.`;
  } else {
    recommendation = `Your TIR is ${tir7.inRange}%. Aim for meals with fewer carbs and a daily walk to improve it.`;
    recommendationAr = `الوقت في النطاق ${tir7.inRange}٪. جرب وجبات بكربوهيدرات أقل ومشياً يومياً لتحسينه.`;
  }

  return {
    greeting: `${enGreeting}, ${name.split(' ')[0]}`,
    greetingAr: `${arGreeting}، ${name.split(' ')[0]}`,
    stats,
    recommendation,
    recommendationAr,
  };
}
