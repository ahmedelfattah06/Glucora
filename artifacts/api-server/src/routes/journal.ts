import { Router } from "express";
import { db, journalEntriesTable } from "@workspace/db";
import { eq, and, gte, desc } from "drizzle-orm";
import { z } from "zod";

const router = Router();

function fmtEntry(e: typeof journalEntriesTable.$inferSelect) {
  return {
    id: e.id, mood: e.mood, energy: e.energy, stress: e.stress,
    sleepHours: e.sleepHours, exerciseMinutes: e.exerciseMinutes,
    symptoms: e.symptoms ?? [], notes: e.notes,
    timestamp: e.timestamp.toISOString(),
  };
}

router.get("/", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const days = Number(req.query["days"] ?? 30);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const entries = await db.select().from(journalEntriesTable)
    .where(and(eq(journalEntriesTable.userId, req.userId), gte(journalEntriesTable.timestamp, since)))
    .orderBy(desc(journalEntriesTable.timestamp));
  return res.json(entries.map(fmtEntry));
});

router.post("/", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const Schema = z.object({
    mood: z.number().int().min(1).max(10).optional(),
    energy: z.number().int().min(1).max(10).optional(),
    stress: z.number().int().min(1).max(10).optional(),
    sleepHours: z.number().optional(),
    exerciseMinutes: z.number().int().optional(),
    symptoms: z.array(z.string()).optional(),
    notes: z.string().optional(),
    timestamp: z.string().optional(),
  });
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const ts = parsed.data.timestamp ? new Date(parsed.data.timestamp) : new Date();
  const [entry] = await db.insert(journalEntriesTable).values({
    userId: req.userId,
    mood: parsed.data.mood ?? null,
    energy: parsed.data.energy ?? null,
    stress: parsed.data.stress ?? null,
    sleepHours: parsed.data.sleepHours ?? null,
    exerciseMinutes: parsed.data.exerciseMinutes ?? null,
    symptoms: parsed.data.symptoms ?? null,
    notes: parsed.data.notes ?? null,
    timestamp: ts,
  }).returning();
  return res.status(201).json(fmtEntry(entry));
});

router.delete("/:id", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const id = Number(req.params["id"]);
  await db.delete(journalEntriesTable).where(and(eq(journalEntriesTable.id, id), eq(journalEntriesTable.userId, req.userId)));
  return res.status(204).send();
});

export default router;
