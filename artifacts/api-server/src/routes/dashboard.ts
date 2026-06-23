import { Router } from "express";
import { db, glucoseReadingsTable, medicationsTable, medicationLogsTable, journalEntriesTable } from "@workspace/db";
import { eq, and, gte, desc } from "drizzle-orm";

const router = Router();

function calcTIR(readings: { value: number }[], targetMin = 70, targetMax = 180) {
  if (readings.length === 0) return { inRange: 0, low: 0, veryLow: 0, high: 0, veryHigh: 0 };
  const total = readings.length;
  const inRange = readings.filter(r => r.value >= targetMin && r.value <= targetMax).length;
  const low = readings.filter(r => r.value < targetMin && r.value >= 54).length;
  const veryLow = readings.filter(r => r.value < 54).length;
  const high = readings.filter(r => r.value > targetMax && r.value <= 250).length;
  const veryHigh = readings.filter(r => r.value > 250).length;
  return {
    inRange: Math.round(inRange / total * 100),
    low: Math.round(low / total * 100),
    veryLow: Math.round(veryLow / total * 100),
    high: Math.round(high / total * 100),
    veryHigh: Math.round(veryHigh / total * 100),
    totalReadings: total,
  };
}

function calcHbA1c(readings: { value: number }[]) {
  if (readings.length === 0) return null;
  const avg = readings.reduce((s, r) => s + r.value, 0) / readings.length;
  return Math.round(((avg + 46.7) / 28.7) * 10) / 10;
}

type Insight = {
  id: string;
  title: string;
  explanation: string;
  action: string;
  confidence: number;
  type: "warning" | "tip" | "positive";
};

type GlucoseReading = {
  value: number;
  context: string;
  timestamp: Date;
};

function generateInsights(readings: GlucoseReading[], targetMin = 70, targetMax = 180): Insight[] {
  const insights: Insight[] = [];
  if (readings.length < 5) return insights;

  const morningReadings = readings.filter((r) => {
    const h = new Date(r.timestamp).getHours();
    return h >= 6 && h <= 9;
  });
  if (morningReadings.length >= 3) {
    const avgMorning = morningReadings.reduce((s, r) => s + r.value, 0) / morningReadings.length;
    if (avgMorning > targetMax) {
      insights.push({
        id: "morning-high",
        title: "Elevated fasting glucose trend",
        explanation: `Your morning readings average ${Math.round(avgMorning)} mg/dL, above your target of ${targetMax} mg/dL.`,
        action: "Consider discussing your evening meal timing and basal insulin with your doctor.",
        confidence: 82,
        type: "warning",
      });
    }
  }

  const afterMeal = readings.filter(r => r.context === "after_meal");
  if (afterMeal.length >= 3) {
    const avgPost = afterMeal.reduce((s, r) => s + r.value, 0) / afterMeal.length;
    if (avgPost > 180) {
      insights.push({
        id: "post-meal-spike",
        title: "Post-meal glucose spikes detected",
        explanation: `Your average post-meal reading is ${Math.round(avgPost)} mg/dL.`,
        action: "A 15-minute walk after meals can reduce post-meal spikes by 20-30%.",
        confidence: 78,
        type: "tip",
      });
    }
  }

  const tir = calcTIR(readings, targetMin, targetMax);
  if (tir.inRange >= 70) {
    insights.push({
      id: "good-tir",
      title: "Excellent time in range",
      explanation: `${tir.inRange}% of your readings are within your target range — that's above the recommended 70% goal.`,
      action: "Keep up your current routine. Your management is working well.",
      confidence: 95,
      type: "positive",
    });
  }

  return insights;
}

router.get("/summary", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);

  const [weekReadings, todayReadings, meds, weekLogs, user] = await Promise.all([
    db.select().from(glucoseReadingsTable).where(and(eq(glucoseReadingsTable.userId, req.userId), gte(glucoseReadingsTable.timestamp, weekAgo))),
    db.select().from(glucoseReadingsTable).where(and(eq(glucoseReadingsTable.userId, req.userId), gte(glucoseReadingsTable.timestamp, todayStart))),
    db.select().from(medicationsTable).where(and(eq(medicationsTable.userId, req.userId), eq(medicationsTable.active, true))),
    db.select().from(medicationLogsTable).where(and(eq(medicationLogsTable.userId, req.userId), gte(medicationLogsTable.takenAt, weekAgo))),
    db.query.usersTable.findFirst({ where: (u, { eq }) => eq(u.id, req.userId!) }),
  ]);

  const weekAvgGlucose = weekReadings.length > 0 ? Math.round(weekReadings.reduce((s, r) => s + r.value, 0) / weekReadings.length) : null;
  const tir = calcTIR(weekReadings, user?.targetMin ?? 70, user?.targetMax ?? 180);
  const hba1c = calcHbA1c(weekReadings);

  const expectedDoses = meds.length * 7;
  const takenDoses = weekLogs.filter(l => !l.skipped).length;
  const adherenceRate = expectedDoses > 0 ? Math.round(takenDoses / expectedDoses * 100) : 100;

  const sleepScore = 75;
  const exerciseScore = 60;
  const symptomScore = 80;
  const healthScore = Math.round(
    tir.inRange * 0.40 + adherenceRate * 0.25 + sleepScore * 0.15 + exerciseScore * 0.10 + symptomScore * 0.10
  );

  const [lastReading] = await db.select().from(glucoseReadingsTable)
    .where(eq(glucoseReadingsTable.userId, req.userId))
    .orderBy(desc(glucoseReadingsTable.timestamp)).limit(1);

  return res.json({
    todayReadings: todayReadings.length,
    weekAvgGlucose,
    lastGlucose: lastReading?.value ?? null,
    lastGlucoseContext: lastReading?.context ?? null,
    lastGlucoseTime: lastReading?.timestamp.toISOString() ?? null,
    timeInRange: tir.inRange,
    adherenceRate,
    healthScore,
    activeMedications: meds.length,
    hba1cEstimate: hba1c,
  });
});

router.get("/tir", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const days = Number(req.query["days"] ?? 7);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const readings = await db.select().from(glucoseReadingsTable)
    .where(and(eq(glucoseReadingsTable.userId, req.userId), gte(glucoseReadingsTable.timestamp, since)));

  const user = await db.query.usersTable.findFirst({ where: (u, { eq }) => eq(u.id, req.userId!) });
  const tir = calcTIR(readings, user?.targetMin ?? 70, user?.targetMax ?? 180);
  return res.json({ ...tir, totalReadings: readings.length });
});

router.get("/insights", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const readings = await db.select().from(glucoseReadingsTable)
    .where(and(eq(glucoseReadingsTable.userId, req.userId), gte(glucoseReadingsTable.timestamp, since)))
    .orderBy(desc(glucoseReadingsTable.timestamp));
  const user = await db.query.usersTable.findFirst({ where: (u, { eq }) => eq(u.id, req.userId!) });
  const insights = generateInsights(readings.map(r => ({ ...r, timestamp: r.timestamp })), user?.targetMin ?? 70, user?.targetMax ?? 180);
  return res.json(insights);
});

export default router;
