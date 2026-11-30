# 2. Architecture

```
soul_outfits/
  client/                React storefront + admin (Vite, TypeScript, Tailwind v4)
    src/app/             router, providers, layouts (StoreLayout, AdminLayout)
    src/features/        one folder per feature (see below)
    src/shared/          design system (ui/), hooks, lib (apiClient, formatPrice)
    src/styles/          globals.css: colour tokens, fonts, grain, cursor
  server/                Express 5 API
    src/modules/         auth, products, categories, orders, customers, settings, uploads, analytics
    src/core/            errors, middleware (auth, validate, rate limit, sanitize), utils
    src/config/          env (Zod-validated), db, cors
    src/scripts/         import-assets, seed-admin, migrations
    tests/               Vitest + Supertest
  docs/                  this guide
```

## Backend rule
`routes` then `controller` (HTTP only) then `service` (business logic) then `model`. Controllers never touch the database.
Every response is `{ success, data, meta?, error? }`.

## Client features (`client/src/features/`)
| Folder | Contents |
|---|---|
| `home/` | Hero, category tiles, New in, lookbook, brand story, trust row |
| `catalog/` | Shop page, product card, filters, API hooks, types |
| `product/` | Product page, zoom viewer, lightbox, fit finder, size guide |
| `cart/` | Zustand store, drawer, cart page, live pricing |
| `checkout/` | Checkout form, Zod schema, confirmation page |
| `order-tracking/` | Track page |
| `wishlist/` | Wishlist + recently viewed stores and page |
| `search/` | Instant search overlay |
| `admin/` | Login, dashboard, orders, products, categories, customers, settings, team |
| `design/` | Component preview (`/design`), 404 |

## Data flow
Browser, `shared/lib/apiClient.ts` (adds cookies, unwraps the response, refreshes admin sessions on 401), TanStack Query cache, components. Cart, wishlist, theme and saved checkout details live in `localStorage` (Zustand persist).

## Money rules (important)
- Prices live only in MongoDB (editable in admin). The browser shows prices but never sends them.
- `POST /orders` takes product id, colour, size, quantity and customer details. The server looks up the price, computes subtotal, delivery and total, and decrements stock atomically. Unknown fields such as `unitPrice` are rejected (HTTP 400).
- Out of stock returns HTTP 409 and nothing is reserved (partial reservations are rolled back).
- Cancelling or returning an order puts the stock back.
