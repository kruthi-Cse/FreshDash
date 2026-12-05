# FreshDash

**Fresh groceries. Smarter shopping. Better savings.**

FreshDash is an original AI-powered hyperlocal grocery delivery ecosystem built for the LevelX Bengaluru AI Workshop. It combines fast e-commerce browsing and checkout with intelligent recipe & meal planning, budget optimization, voice-based ordering, expiry & food-waste reduction, collaborative family carts, **LocalPulse** hyperlocal demand forecasting, and **DealZone** dynamic promotions.

## Problem Statement

Conventional grocery apps treat every neighborhood identically, offer reactive search-only catalogs, ignore household food spoilage, and lack hyperlocal inventory intelligence. FreshDash bridges consumer meal planning and hyperlocal operations in one unified full-stack application.

## Key Features

- **Original Storefront & Catalog**: 28 original FreshDash products across 5 categories (*Orchard & Greens*, *Creamery & Paneer*, *Grains & Spice Mill*, *Bakehouse & Morning*, *Botanical Snacks*) from original partner brands (*Verdant Valley Farms*, *Kaveri Creamery*, *Namma Spice Mill*, *Hearthstone Bakehouse*, *Deccan Orchards*, *Solstice Pantry*, *Malabar Coast Roasters*).
- **FreshDash AI Grocery Assistant**: Natural-language recipe & grocery assistant grounded in live catalog SKUs (`@google/genai` `gemini-4-hydrogen` on the server with automatic deterministic rule-based local fallback).
- **AI Meal Planner**: Daily and weekly meal plans by dietary preference with 1-click ingredient conversion into shopping cart items.
- **Smart Budget Guardian**: Builds balanced grocery baskets within a user-defined budget (`₹`), flags overspend, and suggests affordable category swaps.
- **Voice-Based Shopping**: Uses Web Speech API (`SpeechRecognition`) where supported plus a manual command fallback (`"Add two kilograms of apples and one litre of milk"`) with clarification prompts.
- **LocalPulse Hyperlocal Demand Intelligence**: Aggregates area-level order baselines, search intent, and cart signals across 6 Bengaluru zones (*Indiranagar*, *Koramangala*, *Whitefield*, *Jayanagar*, *HSR Layout*, *Malleshwaram*) to predict 7-day SKU demand with confidence levels and restock alerts.
- **FreshDash DealZone**: Server-validated coupons (`FIRST15`, `SAVE50`, `LOCALINDIRA`, `RESCUE20`, `COMBO30`) supporting first-order rules, area restrictions, combo bundles, and expiry markdowns without artificial countdown timers or negative prices.
- **Expiry Alerts & Food Waste Reducer**: Tracks perishable batch windows (clearly labeled demo batch data when lot tracking is simulated) and recommends zero-waste recipes.
- **Family Shared Shopping Cart**: Authenticated shared household lists with share codes (e.g., `RAO-HOME`), member attribution, quantity editing, and cart sync.
- **Role-Protected Admin Console**: KPI overview, interactive Bengaluru demand heatmap, 7-day forecast table, live stock & product management, order status queue, and DealZone offer creator.

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Express + TypeScript (`server.ts`)
- **AI**: `@google/genai` (`gemini-4-hydrogen`) + deterministic rule-based NLP fallback (`src/lib/aiFallback.ts`)
- **Persistence**: Local JSON file store (`.data/freshdash-db.json`) for zero-config local demo mode + full PostgreSQL/Supabase migration schema (`supabase/migrations/001_initial_schema.sql`)
- **Testing**: Node built-in test runner (`node:test`) via `tsx --test`

## Quick Start

See [SETUP.md](./SETUP.md) for installation, environment configuration, and deployment steps, and [DATABASE.md](./DATABASE.md) for the relational schema and LocalPulse/DealZone design.

## Future Enhancements

- Live Supabase PostgreSQL & Realtime subscriptions for multi-device family carts
- Real payment gateway (Razorpay / UPI Intent) webhook verification
- Courier GPS dispatch integration replacing simulated delivery tracking
