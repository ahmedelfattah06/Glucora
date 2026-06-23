import { Router } from "express";
import { db, glucoseReadingsTable } from "@workspace/db";
import { eq, and, gte, desc } from "drizzle-orm";
import { z } from "zod";

const router = Router();

router.get("/", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const days = Number(req.query["days"] ?? 30);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const readings = await db.select().from(glucoseReadingsTable)
    .where(and(eq(glucoseReadingsTable.userId, req.userId), gte(glucoseReadingsTable.timestamp, since)))
    .orderBy(desc(glucoseReadingsTable.timestamp));
  return res.json(readings.map(r => ({
    id: r.id, value: r.value, unit: r.unit, context: r.context,
    notes: r.notes, timestamp: r.timestamp.toISOString(),
  })));
});

router.post("/", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const Schema = z.object({
    value: z.number().positive(),
    unit: z.string().default("mg/dL"),
    context: z.string().default("random"),
    notes: z.string().optional(),
    timestamp: z.string().optional(),
  });
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const ts = parsed.data.timestamp ? new Date(parsed.data.timestamp) : new Date();
  const [r] = await db.insert(glucoseReadingsTable).values({
    userId: req.userId,
    value: parsed.data.value,
    unit: parsed.data.unit,
    context: parsed.data.context,
    notes: parsed.data.notes ?? null,
    timestamp: ts,
  }).returning();
  return res.status(201).json({ id: r.id, value: r.value, unit: r.unit, context: r.context, notes: r.notes, timestamp: r.timestamp.toISOString() });
});

router.delete("/:id", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const id = Number(req.params["id"]);
  await db.delete(glucoseReadingsTable).where(and(eq(glucoseReadingsTable.id, id), eq(glucoseReadingsTable.userId, req.userId)));
  return res.status(204).send();
});

export default router;
