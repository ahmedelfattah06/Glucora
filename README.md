# Glucora

Glucora is a patient-focused diabetes companion application built as a monorepo with mobile, web, API, and database schema components. The mobile experience is powered by Expo and Supabase, supporting secure authentication, per-user health data storage, and a health tracking workflow for glucose readings, medications, meals, journal entries, and quality-of-life metrics.

## Project Overview

Glucora provides a modern, mobile-first platform for people managing diabetes. It centralizes health data collection, offers actionable tracking tools, and enables a secure Supabase-backed architecture with row-level security for per-user data isolation.

## Features

- Email/password authentication with Supabase
- Persistent mobile session storage via AsyncStorage
- User profile management and preferences
- Glucose reading logging and trend visualization
- Medication scheduling and adherence tracking
- Meal tracking with nutrition details
- Journal entries with AI-assisted fields
- Quality of life and wellbeing tracking
- Timeline dashboard for daily health events
- React Context-based state management
- Drizzle ORM schema definitions for database migration

## Tech Stack

- Expo + React Native + TypeScript
- Expo Router for mobile navigation
- Supabase Auth + Postgres
- Drizzle ORM for database schema
- `@supabase/supabase-js` for client communication
- `@react-native-async-storage/async-storage` for mobile persistence
- `@tanstack/react-query` for data fetching patterns
- `zod` for validation and type safety

## Screenshots

> Add screenshots to `/assets` or your preferred image folder and update these references accordingly.

- **Authentication** — login and registration flow
- **Timeline** — consolidated event feed for glucose, meals, medications, and journal entries
- **Meals** — meal tracking and nutrition summaries
- **Goals** — health goal creation and progress
- **Journal** — text-based logging with AI summary fields
- **Predictions** — predictive insights and trend analysis
- **Settings** — profile and preferences management

## Installation

```bash
cd C:/Users/user/Downloads/Glucora-main
pnpm install
```

### Run the mobile app

```bash
cd artifacts/mobile
pnpm exec expo start
```

### Validate mobile TypeScript

```bash
cd artifacts/mobile
pnpm exec tsc -p tsconfig.json --noEmit
```

## Environment Variables

The mobile application requires the following environment variables at runtime:

- `EXPO_PUBLIC_SUPABASE_URL` — Supabase project URL
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon/public key

`artifacts/mobile/app.config.ts` copies these values into Expo runtime config, making them available through `Constants.expoConfig.extra`.

## Supabase Setup

1. Create a Supabase project.
2. Enable email/password authentication.
3. Create the `profiles` table and mobile domain tables for glucose readings, medications, medication logs, journals, notifications, meals, goals, and QoL entries.
4. Configure row-level security policies to restrict access by `auth.uid()`.
5. Optionally use the Drizzle ORM schema in `lib/db/src/schema/mobile.ts` to generate migrations and validate column definitions.

### Recommended Supabase policies

- `profiles`: enforce access only for rows where `id = auth.uid()`.
- `mobile_*` tables: enforce access only for rows where `user_id = auth.uid()`.

## Project Structure

```text
Glucora-main/
├── artifacts/
│   ├── api-server/         # API server components
│   ├── glucora-web/        # Web frontend
│   ├── mobile/             # Expo mobile app
│   └── mockup-sandbox/     # Design/demo sandbox
├── lib/
│   ├── api-client-react/   # Generated client hooks for web
│   ├── api-spec/           # OpenAPI spec and config
│   ├── api-zod/            # Generated API types and validation
│   └── db/                 # Drizzle database schema
├── scripts/                # Repo utility scripts
├── package.json            # Workspace manifest
├── pnpm-workspace.yaml     # pnpm workspace definition
├── pnpm-lock.yaml          # dependency lockfile
└── tsconfig.json           # TypeScript workspace config
```

### Mobile app details

- `artifacts/mobile/app/` — Expo Router pages and layout
- `artifacts/mobile/context/` — `AuthContext` and `DataContext`
- `artifacts/mobile/utils/supabase.ts` — Supabase client initialization and persistence config
- `artifacts/mobile/app.json` / `artifacts/mobile/app.config.ts` — Expo configuration
- `artifacts/mobile/package.json` — mobile package manifest and scripts

## Future Improvements

- Add offline sync and background data reconciliation
- Implement push notifications for medication reminders and alerts
- Improve AI insights with server-side processing
- Add pagination and performance optimizations for large data sets
- Expand accessibility and localization support
- Harden Supabase security with audit logging and custom policies

## Contributors

- Glucora project maintainers and contributors
- This repository is intended for collaboration; contributions are welcome via issues and pull requests.

---

If you would like, I can also add a shorter `README` version tailored specifically to the mobile app only.