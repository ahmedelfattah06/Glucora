import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createHash } from "crypto";
import jwt from "jsonwebtoken";

const router = Router();

const JWT_SECRET = process.env.SESSION_SECRET ?? "glucora-dev-secret";
const JWT_EXPIRES = "30d";

const PW_SALT = "glucora-pw-salt-2026";

function hashPassword(pw: string) {
  return createHash("sha256").update(PW_SALT + pw).digest("hex");
}

function signToken(userId: number) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

function formatUser(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    diabetesType: u.diabetesType,
    targetMin: u.targetMin,
    targetMax: u.targetMax,
    age: u.age,
    weight: u.weight,
    height: u.height,
    createdAt: u.createdAt.toISOString(),
  };
}

const LoginSchema = z.object({ email: z.string(), password: z.string() });
const RegisterSchema = z.object({ email: z.string(), password: z.string().min(6), name: z.string().min(1) });

router.post("/login", async (req, res) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const { email, password } = parsed.data;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase())).limit(1);
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  return res.json({ token: signToken(user.id), user: formatUser(user) });
});

router.post("/register", async (req, res) => {
  const parsed = RegisterSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const { email, password, name } = parsed.data;
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase())).limit(1);
  if (existing.length > 0) return res.status(400).json({ error: "Email already registered" });
  const [user] = await db.insert(usersTable).values({
    email: email.toLowerCase(),
    passwordHash: hashPassword(password),
    name,
  }).returning();
  return res.status(201).json({ token: signToken(user.id), user: formatUser(user) });
});

router.get("/me", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId)).limit(1);
  if (!user) return res.status(401).json({ error: "User not found" });
  return res.json(formatUser(user));
});

router.patch("/me", async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
  const UpdateSchema = z.object({
    name: z.string().optional(),
    diabetesType: z.string().optional(),
    targetMin: z.number().int().optional(),
    targetMax: z.number().int().optional(),
    age: z.number().int().optional(),
    weight: z.number().optional(),
    height: z.number().optional(),
  });
  const parsed = UpdateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const [user] = await db.update(usersTable).set(parsed.data).where(eq(usersTable.id, req.userId)).returning();
  return res.json(formatUser(user));
});

export default router;
