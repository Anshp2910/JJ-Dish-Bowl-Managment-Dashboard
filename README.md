# Jay Jalaram Rentals

Dish & Bowl Rental Management dashboard — track rental orders, inventory, customers, returns, and missing-item charges.

Live site: **https://anshp2910.github.io/Jay-jalaram-/**

---

## Stack

- React 19 + TypeScript + Vite (static SPA, no backend)
- `localStorage` store (`jay-jalaram-store` key) for persistence
- Seed data included in `src/seed.ts` — realistic Indian dish & bowl rental data (Meerut/Lucknow/Agra customers, steel thali sets, katori bowls, melamine plates, brass jhari, etc.)

---

## Setup

```bash
npm install
```

---

## Run (dev server)

```bash
npm run dev
```

---

## Build

```bash
npm run build
```

Output: `dist/` (static files for hosting).

```bash
npm run lint   # oxlint — 0 warnings, 0 errors
```

---

## Deploy

GitHub Pages via Actions workflow (`.github/workflows/deploy.yml`):

- On push to `main`, the workflow builds `dist/` and deploys to GitHub Pages.
- Live URL: `https://anshp2910.github.io/Jay-jalaram-/`

Pages source is configured as **GitHub Actions** on the `main` branch. No manual deploy step needed — push to `main` triggers deployment automatically.

---

## Features

- **Dashboard** — KPIs (total revenue, active orders out, pending dues, items out vs available), revenue trend chart, top rented items, order list
- **Customers** — list, search, view history, edit, delete
- **Inventory** — list, search, stock health, edit, delete
- **Orders** — full order list with status, Track/Return modal, View Bill
- **New Order modal** — select customer, add new customer, pick items with qty, set dates, delivery address, auto-generated order number
- **Order Tracking modal** — status timeline, return quantity audit (editable for active orders), payment summary, recorded loss log
- **Reset Sample Data** — restores seed data from `localStorage`
