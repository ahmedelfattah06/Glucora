import { Router } from "express";
import { db, medicationsTable, medicationLogsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

const router = Router();

function fmtMed(m: typeof medicationsTable.$inferSelect) {
  return { id: m.id, name: m.name, dosage: m.dosage, frequency: m.frequency, type: m.type, notes: m.notes, active: m.active };
}

router.get("/", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const meds = await db.select().from(medicationsTable).where(eq(medicationsTable.userId, req.userId));
  return res.json(meds.map(fmtMed));
});

router.post("/", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const Schema = z.object({
    name: z.string().min(1),
    dosage: z.string().min(1),
    frequency: z.string().min(1),
    type: z.string().default("oral"),
    notes: z.string().optional(),
  });
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const [m] = await db.insert(medicationsTable).values({ userId: req.userId, ...parsed.data, notes: parsed.data.notes ?? null }).returning();
  return res.status(201).json(fmtMed(m));
});

router.patch("/:id", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const id = Number(req.params["id"]);
  const Schema = z.object({
    name: z.string().optional(),
    dosage: z.string().optional(),
    frequency: z.string().optional(),
    type: z.string().optional(),
    notes: z.string().optional(),
    active: z.boolean().optional(),
  });
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const [m] = await db.update(medicationsTable).set(parsed.data).where(and(eq(medicationsTable.id, id), eq(medicationsTable.userId, req.userId))).returning();
  if (!m) return res.status(404).json({ error: "Not found" });
  return res.json(fmtMed(m));
});

router.delete("/:id", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const id = Number(req.params["id"]);
  await db.delete(medicationsTable).where(and(eq(medicationsTable.id, id), eq(medicationsTable.userId, req.userId)));
  return res.status(204).send();
});

router.post("/:id/log", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const medicationId = Number(req.params["id"]);
  const Schema = z.object({ takenAt: z.string(), skipped: z.boolean().default(false) });
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const [log] = await db.insert(medicationLogsTable).values({
    medicationId, userId: req.userId,
    takenAt: new Date(parsed.data.takenAt),
    skipped: parsed.data.skipped,
  }).returning();
  return res.status(201).json({ id: log.id, medicationId: log.medicationId, takenAt: log.takenAt.toISOString(), skipped: log.skipped });
});

export default router;
