# FreshDash Setup & Deployment Guide

## Prerequisites

- Node.js 20+
- npm 10+

## Installation

```bash
npm install
```

## Environment Variables

Copy `.env.example` to `.env` if deploying with external services:

```env
GEMINI_API_KEY=
APP_URL=http://localhost:3000
SESSION_SECRET=
DATABASE_URL=
SUPABASE_URL=
SUPABASE_ANON_KEY=
```

> **Local Demo Mode:** FreshDash runs completely offline/locally without requiring `GEMINI_API_KEY`, Supabase, or paid APIs. When `GEMINI_API_KEY` is absent, FreshDash AI and Meal Planner automatically use the deterministic rule-based catalog engine.

## Running Locally

Development server (Express API + Vite SPA middleware on port 3000):

```bash
npm run dev
```

Open `http://localhost:3000`.

### Demo Accounts & Workshop Admin Setup

- **Demo Customer:** Click **Continue as Demo Customer (Aarav Rao)** on the **Account** tab (pre-seeded with saved Bengaluru addresses, loyalty points, a sample order, and the `RAO-HOME` family shared list).
- **Admin Console:** On first run (when no admin password is configured), open **Account -> Setup Admin** to set your workshop admin password and unlock the **Admin Console** (`LocalPulse` heatmap, inventory, orders, and `DealZone` manager).

## Verification & Quality Checks

```bash
npm test        # Runs pricing, DealZone, LocalPulse, and AI fallback unit tests
npm run typecheck
npm run lint
npm run build   # Builds production client bundle into dist/
npm start       # Serves production Express + dist/ bundle on port 3000
```

## GitHub & Production Deployment

1. Build the production frontend with `npm run build`.
2. Start the Node server with `npm start` (`NODE_ENV=production tsx server.ts`) on port `3000`.
3. To connect PostgreSQL/Supabase in production, execute `supabase/migrations/001_initial_schema.sql` and configure `DATABASE_URL` / `SUPABASE_URL`.
