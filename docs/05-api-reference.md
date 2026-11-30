# 5. API reference

Base URL `http://localhost:4000/api/v1`. CORS: `CLIENT_ORIGINS=*` allows any site without credentials; a comma-separated list allows only those sites, with cookies. Replies: `{ "success": true, "data": ..., "meta": ... }` or `{ "success": false, "error": { "code", "message", "details?" } }`.
Admin routes need the `so_access` cookie (set by `/auth/login`).

## Public
| Method | Path | Notes |
|---|---|---|
| GET | `/health` | Status and DB connection |
| GET | `/categories` | Active categories, sorted |
| GET | `/products` | Query: `category` (slug), `color`, `size`, `q`, `minPrice`, `maxPrice`, `sort` (`featured`, `newest`, `price-asc`, `price-desc`), `page`, `limit` (max 60) |
| GET | `/products/:slug` | Product plus `related` |
| GET | `/settings/public` | Delivery charges, sizes, announcement, contacts, size chart, fit rules, hero |
| POST | `/orders` | Rate limited (10 per 10 min per IP). Body below |
| GET | `/orders/track?orderNumber=&phone=` | Both required |
| GET | `/sitemap.xml` (server root, not under `/api/v1`) | Live sitemap |

`POST /orders` body:
```json
{ "items": [{ "productId": "...", "color": "Black", "size": "M", "quantity": 1 }],
  "customer": { "name": "...", "phone": "01712345678", "altPhone": "", "district": "Dhaka", "area": "Mirpur", "address": "...", "note": "" } }
```
Errors: `400` validation (including any extra field such as a price), `409` out of stock (`details` has product/colour/size).

## Auth
| Method | Path | Notes |
|---|---|---|
| POST | `/auth/login` | `{ email, password }`. 8 failures per 15 min per IP; account locks after 5 |
| POST | `/auth/refresh` | Uses the `so_refresh` cookie |
| POST | `/auth/logout` | Clears cookies |
| GET | `/auth/me` | Current admin |
| POST | `/auth/change-password` | `{ current, next }` (min 10 chars); signs out other sessions |

## Admin (cookie required)
| Method | Path | Notes |
|---|---|---|
| GET | `/admin/orders` | `status`, `from`, `to`, `q`, `page`, `limit`; `meta.counts` per status |
| GET | `/admin/orders/export.csv` | Same filters |
| GET | `/admin/orders/badge` | `{ unseen, pending }` for polling |
| PATCH | `/admin/orders/bulk-status` | `{ ids, status, note? }`, per-order results |
| GET | `/admin/orders/:id` | Includes `duplicateWarning` |
| GET | `/admin/orders/:id/invoice` | Print-ready HTML |
| PATCH | `/admin/orders/:id/status` | `{ status, note? }` |
| PATCH | `/admin/orders/:id` | `{ customer?, items?, adminNotes? }` |
| GET | `/admin/analytics/summary?range=today\|7d\|30d` | KPIs, daily series, top products, low stock, latest |
| GET | `/admin/customers`, `/admin/customers/:phone/orders` | Grouped by phone |
| GET POST | `/admin/products` | List (`includeInactive`, `q`, `category`) / create |
| GET PATCH DELETE | `/admin/products/:id` | DELETE is a soft delete |
| POST | `/admin/products/:id/duplicate` | Hidden copy |
| POST | `/admin/products/:id/variants` | `{ colorName, colorHex, sizes }` |
| PATCH DELETE | `/admin/products/:id/variants/:vid` | Edit colour/stock, remove |
| POST | `/admin/products/:id/variants/:vid/images` | multipart `images[]`, field `type` = `main` or `live` |
| PUT | `/admin/products/:id/variants/:vid/images/order` | `{ order: [indexes] }` |
| PATCH DELETE | `/admin/products/:id/variants/:vid/images/:idx` | Change type/alt, delete |
| GET POST PUT PATCH DELETE | `/admin/categories`, `/reorder`, `/:id` | CRUD and reorder |
| POST | `/admin/uploads` | multipart `image`, returns `{ url }` |
| GET PUT | `/admin/settings` | PUT is owner only |
| GET POST DELETE | `/admin/admins`, `/:id` | Owner only |

## Order statuses
`pending`, `confirmed`, `shipped`, `delivered`, `cancelled`, `returned`. Allowed moves: pending to confirmed or cancelled; confirmed to shipped or cancelled; shipped to delivered or returned; delivered to returned.

## Data models (MongoDB)
`Category`, `Product` (embedded `variants[]` with `images[]` and `sizes[]`), `Order` (price snapshots in each line, `statusHistory`), `Settings` (single document), `Admin`, `Counter` (order numbers start at SO-24101).
