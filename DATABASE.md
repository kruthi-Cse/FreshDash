# FreshDash Database & Intelligence Architecture

## Relational Schema (`supabase/migrations/001_initial_schema.sql`)

FreshDash defines a normalized PostgreSQL/Supabase schema covering 22 tables:

1. **Identity & Addresses**: `users`, `profiles`, `addresses`, `loyalty_points`
2. **Catalog & Stock**: `categories`, `products`, `inventory`
3. **Carts & Orders**: `shopping_carts`, `cart_items`, `orders`, `order_items`, `payments`
4. **AI & Household Planning**: `shopping_lists`, `meal_plans`, `expiry_records`, `family_shared_lists`, `family_list_members`, `family_list_items`
5. **DealZone & LocalPulse**: `offers`, `coupons`, `coupon_usage`, `product_demand_records`, `forecasts`

## Local Persistence Store (`server/store.ts`)

For zero-config workshop evaluation, `server/store.ts` persists state in `.data/freshdash-db.json`:

- Passwords are salted and hashed using `crypto.scryptSync` and verified with `crypto.timingSafeEqual`.
- Session tokens are HMAC-SHA256 signed Bearer tokens held in React memory (never stored in browser `localStorage`).
- Checkout atomically validates product stock, verifies DealZone coupon eligibility on the server, decrements inventory, awards loyalty points, and creates expiry tracking records for perishable purchases.

## LocalPulse Demand Forecasting (`src/lib/forecast.ts`)

LocalPulse computes 7-day predicted demand per Bengaluru zone (`Indiranagar`, `Koramangala`, `Whitefield`, `Jayanagar`, `HSR Layout`, `Malleshwaram`) using:

- Weighted historical 7-day order velocity (`0.65`)
- Aggregated cart add activity (`0.42`)
- Area search intent signals (`0.18`)
- Seasonal/trending multiplier (`1.08` for trending SKUs, `0.98` baseline)

Privacy & Transparency Rules:
- Only aggregated area-level counts are surfaced; individual customer histories are never exposed.
- Synthetic workshop baselines are explicitly labeled in both customer-facing trends and the Admin Console.

## DealZone Business Rules (`src/lib/pricing.ts`)

- All coupon rules (`FIRST15`, `SAVE50`, `LOCALINDIRA`, `RESCUE20`, `COMBO30`) are validated server-side via `/api/coupons/validate` and re-verified during `POST /api/orders`.
- Prevents negative prices, blocks repeat single-use redemptions per user, and enforces area, category, and minimum-order thresholds.
