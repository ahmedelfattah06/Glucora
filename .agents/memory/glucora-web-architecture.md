---
name: Glucora Web App Architecture
description: Key decisions for the glucora-web artifact and api-server backend
---

# Glucora Web App

## Stack
- Frontend: React + Vite + Wouter (routing) + TanStack Query + Recharts + shadcn/ui
- Backend: Express 5 + Drizzle ORM + PostgreSQL
- Auth: JWT stored in localStorage as `glucora_token`; axios interceptor attaches Bearer token

## Demo credentials
- Email: test@glucora.com / Password: 123456
- User id: 1 (Alex Johnson)

## Password hashing
**Why:** SESSION_SECRET is set as an env var in the Replit environment, so using it as a password salt causes the hash to differ between code and seed values. Use a fixed internal salt instead.
**How to apply:** `hashPassword` uses `PW_SALT = "glucora-pw-salt-2026"` + sha256, NOT SESSION_SECRET. The seed hash for "123456" is `b802232139057e5fc93cc91d38672458123e027b6bb9d00bc28ee403ff2ae662`.

## zod import in api-server
**Why:** esbuild can't resolve `zod/v4` subpath. Use `import { z } from "zod"` in all server routes.

## Theme provider
The glucora-web artifact uses a custom ThemeProvider in `src/components/theme-provider.tsx` (not next-themes). Import `useTheme` from `@/components/theme-provider`, not from `next-themes`.

## Routing
Wouter uses `base={import.meta.env.BASE_URL.replace(/\/$/, "")}` to work with the path-based proxy.

## Key API routes
- POST /api/auth/login, /api/auth/register
- GET /api/auth/me, PATCH /api/auth/me
- GET/POST/DELETE /api/glucose
- GET/POST/PATCH/DELETE /api/medications, POST /api/medications/:id/log
- GET/POST/DELETE /api/journal
- GET /api/dashboard/summary, /api/dashboard/tir, /api/dashboard/insights
