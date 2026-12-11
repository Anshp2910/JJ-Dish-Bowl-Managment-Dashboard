# Jay Jalaram Rentals — Dish & Bowl Rental Management

Production-ready rental operations app for a dish, bowl and serving-thali rental
business. Track orders end to end — booking, dispatch, return inspection with
missing/damage billing, settlement — across four modules: **Dashboard**,
**Orders**, **Customers** and **Inventory**.

Built with React 19 + TypeScript (strict) + Vite, Recharts, Express + Postgres,
and a hand-rolled "Modern Indian Heritage" design system (terracotta / peacock
teal / marigold gold on warm kora cotton, 8pt grid, tabular numerals, ₹ in `en-IN`).

---

## Modules

| Module | What it does |
|---|---|
| **Dashboard** (`#/dashboard`) | 4 KPI cards (total revenue, active orders out, pending balance dues, items out vs available), revenue & orders trend chart (base rentals vs missing/damage recovery), top-rented items, and a live active-orders table with Track / Return and View Bill actions. |
| **Orders** (`#/orders`) | Every order with status filter chips, search, per-order balances, and the full tracking workflow. |
| **Order tracking** | 4-step timeline (Booked → Out for Delivery → Return Inspection → Settled), editable return-quantity audit with live missing-charge calculation, itemised payment summary, loss log, and settlement. |
| **New Order** | Searchable customer picker or inline new-customer entry, auto order number, auto rental duration, stock-validated item selector, and a live price footer (total / advance / balance). |
| **Customers** (`#/customers`) | Directory with order counts, business value, pending dues; add/edit modal; slide-over drawer with full order and missing-item history. |
| **Inventory** (`#/inventory`) | Full CRUD over dish & bowl SKUs with available stock, low-stock pills, rent price and missing charge; deletion is blocked while stock is out on an active order. |

## Architecture

```
src/
  App.tsx                  hash routing + modal orchestration + toasts
  store.ts                 reactive client cache over the REST API (localStorage seed fallback)
  seed.ts                  sample dataset — all totals/stock derived from order specs
  types.ts                 shared domain types
  lib/                     utils (en-IN formatting), status labels, printable invoice, toasts
  components/              SidebarLayout, Dashboard, OrdersPage, CustomersPage, InventoryPage
  components/orders/       NewOrderModal, OrderTrackingModal, OrderBillModal
  components/ui/           Modal, ConfirmDialog, StatusBadge
server.ts                  Express + Postgres REST API (npm run api)
api/                        Vercel serverless variant of the same API (for Vercel deploys)
schema.sql                 Postgres schema (psql "$DATABASE_URL" -f schema.sql)
scripts/mock-api.mjs       in-memory API with the same contract (no database needed)
scripts/e2e-verify.mjs     45-check Playwright verification of the full lifecycle
archive/                   earlier experiments kept for reference (not built or shipped)
```

**Data flow:** every mutation goes through `store.ts`, which calls the API,
refreshes the cache and notifies subscribers — so the dashboard, orders,
inventory and customers all update instantly after any change. If the API is
unreachable the app shows the sample dataset and labels itself *Offline*;
mutations then surface a clear error instead of silently failing.

## Setup

```bash
npm install

# 1. Database (any Postgres; Neon works great)
createdb jay-jalaram            # or use a hosted URL
psql "$DATABASE_URL" -f schema.sql

# 2. Configure
cp .env.example .env            # then set DATABASE_URL

# 3. Run both tiers
npm run api                     # API on :3001
npm run dev                     # app on :5173
```

`npm run build` typechecks everything (app, server and API functions) and
produces `dist/`.

### Without a database

`npm run mock:api` starts an in-memory API with the identical contract, and
`npm run verify:e2e` runs the full 45-check browser verification against it.

## Verification

- `npm run build` — `tsc -b` (strict) + `vite build`
- `npm run lint` — oxlint
- `npm run verify:e2e` — Playwright: KPIs vs API, create order (live pricing +
  stock deduction), status advance, return inspection with missing charges,
  settlement, bill view, order filters/search, customer drawer + add, inventory
  add + delete guard, and responsive checks at 375/768/1280px

## Design system

Tokens in `src/index.css`: `--bg-canvas #FAF8F5`, `--bg-surface #FFFFFF`,
`--bg-subtle #F3EFEA`, `--text-primary #1C1917`, `--text-secondary #57534E`,
`--brand-primary #C2410C` (terracotta), `--brand-secondary #0F766E` (peacock),
`--brand-gold #D97706` (marigold). Fraunces for headings, Plus Jakarta Sans for
UI/data, `tabular-nums` on all money/quantities/dates, 240px collapsible
sidebar + 64px sticky header, 24px container padding, 3px gold focus rings,
and full `prefers-reduced-motion` support.