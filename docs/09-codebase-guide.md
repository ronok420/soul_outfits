# 9. Codebase guide: the whole project from A to Z

Read this to understand **what every folder and file does, how the pieces talk to each other, and where to change things**. It covers the backend (`server/`), the frontend (`client/`), the config around them and the deploy files.

Other docs: how to run it (`01`), architecture summary (`02`), customer features (`03`), admin panel (`04`), API endpoints (`05`), deployment (`06`, `07`, `08`).

---

## Contents
1. [What the project is](#1-what-the-project-is)
2. [Tech stack](#2-tech-stack)
3. [Repository map](#3-repository-map)
4. [Backend (`server/`)](#4-backend-server)
5. [Frontend (`client/`)](#5-frontend-client)
6. [Request flows, end to end](#6-request-flows-end-to-end)
7. [Configuration and environment variables](#7-configuration-and-environment-variables)
8. [Security model](#8-security-model)
9. [Tests and quality tooling](#9-tests-and-quality-tooling)
10. [Deploy files](#10-deploy-files)
11. [Recipes: how to change common things](#11-recipes-how-to-change-common-things)
12. [Legacy and one-off files](#12-legacy-and-one-off-files)
13. [Glossary](#13-glossary)

---

## 1. What the project is
**Soul Outfits** is a menswear store for Bangladesh. Customers browse, add to cart and place a **Cash on Delivery** order (no online payment). The owner confirms and ships orders from an **admin panel**. Prices are in BDT (৳).

Two apps in one repository (npm workspaces):
- **`client/`**: React single-page app. It contains the public storefront **and** the admin panel (under `/admin`).
- **`server/`**: Express REST API on MongoDB (`/api/v1`).

Golden rule: **the server decides prices and stock**. The browser only shows prices; when an order is placed the server looks up every price in the database, computes totals and decrements stock atomically.

## 2. Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, TypeScript, Tailwind CSS v4 (CSS-first `@theme`), React Router (lazy routes), TanStack Query (server data), Zustand (cart, wishlist, theme), React Hook Form + Zod (forms), `motion` (animation), Lenis (smooth scroll), Recharts (admin chart), lucide-react (icons) |
| Backend | Node 22, Express 5, TypeScript, Mongoose (MongoDB), Zod, JWT + bcrypt, helmet, cors, express-rate-limit, hpp, pino, multer, sharp, Cloudinary |
| Storage | MongoDB Atlas (data), Cloudinary or local disk (photos) |
| Tooling | ESLint, Prettier, Husky + lint-staged, Vitest, Supertest |
| Hosting | Netlify (site) + Render (API); Vercel files also included |

## 3. Repository map

```
soul_outfits/
├─ package.json            npm workspaces root (client + server); root scripts: dev, build, test, lint, seed:cloudinary
├─ package-lock.json       the ONLY lockfile (npm workspaces read just this one)
├─ .nvmrc                  Node 22
├─ .gitignore              ignores .env, node_modules, dist, server/uploads
├─ .prettierrc             code style
├─ eslint.config.js        shared ESLint config (typescript-eslint)
├─ .husky/pre-commit       runs lint-staged before every commit
├─ README.md               project overview and quick start
├─ docs/                   all guides (you are here)
├─ netlify.toml            Netlify build + security headers
├─ render.yaml             Render blueprint for the API
├─ vercel.json             Vercel "Services" config (only if you deploy on Vercel)
├─ vercel.classic.json     older Vercel single-project config (fallback)
├─ api/index.js            Vercel function entry (classic Vercel layout only)
├─ sweater_photo/          ORIGINAL product photos + logo (input for the import script; not served)
│
├─ server/                 ── BACKEND ──
│  ├─ package.json, tsconfig.json, vitest.config.ts
│  ├─ .env.example         every setting with comments (copy to .env)
│  ├─ Dockerfile, .dockerignore   container deploy (VPS)
│  ├─ uploads/             local photo storage (dev only, git-ignored)
│  ├─ src/
│  │  ├─ server.ts         starts the API (connects DB, listens on PORT)
│  │  ├─ serverless.ts     Vercel entry (cached DB connection, exports a handler)
│  │  ├─ app.ts            builds the Express app: middleware + all routes
│  │  ├─ config/           env.ts, db.ts, cors.ts
│  │  ├─ core/             errors/, middleware/, utils/   (shared plumbing)
│  │  ├─ modules/          one folder per feature (see 4.4)
│  │  └─ scripts/          command-line tools (import photos, seed admin, ...)
│  └─ tests/               Vitest + Supertest
│
└─ client/                 ── FRONTEND ──
   ├─ package.json, vite.config.ts, vitest.config.ts, tsconfig*.json
   ├─ .env.example, index.html
   ├─ public/              static files served as-is (logos, favicons, robots.txt, _redirects)
   ├─ scripts/sitemap.mjs  optional build-time sitemap generator
   ├─ src/
   │  ├─ main.tsx          entry: mounts <Providers><AppRouter/></Providers>
   │  ├─ app/              router.tsx, providers.tsx, layouts/
   │  ├─ features/         one folder per feature (see 5.4)
   │  ├─ shared/           design system (ui/), hooks/, lib/
   │  └─ styles/globals.css   colour tokens, fonts, grain, cursor label
   └─ tests/               Vitest (cart, prices, checkout validation, fit finder)
```

---

## 4. Backend (`server/`)

### 4.1 Layers (the one rule)
```
HTTP request
  → routes        (path + middleware + which controller)
  → controller    (HTTP only: read req, call service, send response)
  → service       (business rules: pricing, stock, status flow)
  → model         (Mongoose schema: the database)
```
Controllers never touch the database directly. Every response is `{ success, data, meta?, error? }` (`core/utils/respond.ts`). Errors are thrown as `AppError` and turned into JSON by `core/errors/handler.ts`.

### 4.2 Startup: `app.ts` in order
1. `trust proxy` (so rate limits see the real IP behind Render/Netlify)
2. `pino-http` request logging with a request id
3. `helmet` security headers
4. `corsMiddleware` (see 4.3)
5. `express.json` (100 KB limit) and `cookie-parser`
6. `sanitize` (strips Mongo operators), `hpp` (parameter pollution)
7. `/uploads` static files (local storage mode)
8. `GET /` friendly status, `GET /sitemap.xml`
9. `/api/v1` router: rate limit, then every module router (listed in 4.4)
10. 404 handler, then the error handler

### 4.3 `config/` and `core/`

| File | Purpose |
|---|---|
| `config/env.ts` | Reads and **validates** `.env` with Zod; refuses to start on bad config (for example Cloudinary mode without credentials, or `CLIENT_ORIGINS=*` with `COOKIE_SAMESITE=none`). Exports `env`, `clientOrigins`, `siteUrl` |
| `config/db.ts` | `connectDb()`: Mongoose connect (smaller pool on Vercel) |
| `config/cors.ts` | `CLIENT_ORIGINS=*`: any site, never with cookies. A list: only those sites, with cookies, others get 403. `SITE_URL` is always allowed |
| `core/errors/AppError.ts` | Error with HTTP status and code (`badRequest`, `unauthorized`, `forbidden`, `notFound`, `conflict`) |
| `core/errors/handler.ts` | Turns Zod errors, `AppError` and unexpected errors into the JSON shape; 404 handler |
| `core/middleware/auth.ts` | `requireAuth` (verifies the `so_access` cookie JWT), `requireRole('owner')` |
| `core/middleware/validate.ts` | `validate({ body, query, params })` runs Zod and replaces the request data with the parsed result |
| `core/middleware/rateLimit.ts` | `apiLimiter` (300/min), `orderLimiter` (10 per 10 min), `loginLimiter` (8 failures per 15 min) |
| `core/middleware/sanitize.ts` | Express-5-safe removal of keys starting with `$` or containing `.` (NoSQL injection) |
| `core/utils/pricing.ts` | `computeTotals(lines, zone, settings)`: subtotal, delivery (with free-delivery threshold), total |
| `core/utils/districts.ts` | The 64 districts and `zoneForDistrict` (Dhaka = inside, else outside) |
| `core/utils/slug.ts`, `respond.ts`, `logger.ts` | slugify, response helper, pino logger |

### 4.4 Modules (`src/modules/<feature>/`)
Each feature has `*.routes.ts` (paths), `*.controller.ts` (HTTP), `*.service.ts` (logic), `*.model.ts` (database) and `*.schema.ts` (Zod input rules), as needed.

| Module | What it owns | Key points |
|---|---|---|
| `auth` | Admin accounts and sessions | `admin.model` (name, email, bcrypt hash, role `owner`/`staff`, lockout fields, `tokenVersion`). Login sets two **httpOnly** cookies: `so_access` (15 min) and `so_refresh` (7 days, path `/api/v1/auth`). 5 wrong passwords lock the account for 15 minutes. `change-password` bumps `tokenVersion` (signs out other sessions). Routes: `/auth/*` and owner-only `/admin/admins` |
| `categories` | Shop categories | name, slug, description, cover image, sort order, active. Public list; admin CRUD + reorder. Delete is blocked while products use it |
| `products` | The catalogue | `product.model`: name, slug, category, texts, `basePrice`, `compareAtPrice`, tags, flags (`isFeatured`, `isNewArrival`, `isActive`), `deletedAt` (soft delete), embedded `variants[]` (colour name/hex, `images[]`, `sizes[]` with `stock`). `product.service`: public filtering/sorting/pagination, admin CRUD, duplicate, variant and image management (upload, reorder, main/live, delete). `sitemap.routes`: `/sitemap.xml` |
| `orders` | Orders | See 4.5. `order.extras` builds the print invoice HTML and the CSV export (formula-safe, HTML-escaped) |
| `customers` | Customer list | Not a collection: aggregated from orders by phone |
| `settings` | Store settings (one document) | Delivery charges, free-delivery threshold, offered sizes, announcement text, contacts, hero photo, size chart, fit-finder rules. Public read; owner-only write |
| `uploads` | Photos | `image.service` (sharp pipeline), `storage.ts` (local or Cloudinary), `upload.middleware` (multer: type + 15 MB limits), `upload.routes` (generic admin upload for cover/hero images) |
| `analytics` | Dashboard numbers | `/admin/analytics/summary`: revenue, orders, average order value, pending count, daily series, top products, low stock, latest orders |

### 4.5 Orders in detail (`order.service.ts`)
**Placing an order** (`POST /orders`):
1. Zod (`order.schema.ts`) validates the body. It is `.strict()`: **any extra field, such as a price, is rejected**. Phones are normalised (`+880...` to `01...`) and must match `01[3-9]\d{8}`.
2. `reserve()` loops over the items. For each it loads the product from the database, finds colour and size, and takes stock with one atomic `updateOne` whose **filter includes `stock >= quantity`**. If it matched nothing, the item is out of stock: everything already reserved is rolled back and the API answers `409`.
3. Unit prices come from the database (`basePrice`), never from the request.
4. Delivery zone comes from the district; `computeTotals` adds the delivery charge (0 above the free-delivery threshold).
5. The order number comes from an atomic counter: `SO-24101`, `SO-24102`, ...
6. A duplicate check counts other non-cancelled orders from the same phone in the last 24 hours and stores it in `flags.duplicateCount`.
7. If saving the order fails, the reserved stock is released.

**Status flow**: `pending → confirmed → shipped → delivered`; `pending/confirmed → cancelled`; `shipped/delivered → returned`. Skipping steps is refused. Cancelling or returning puts stock back. Every change is appended to `statusHistory` with who and a note. Editing items (only while pending/confirmed) reserves the new quantities first, then releases the old ones.

**Tracking** (`GET /orders/track`) needs both the order number **and** the phone, and returns only safe fields.

### 4.6 Photos pipeline (`modules/uploads`)
`processImage(buffer, keyBase)`:
1. Checks the file really decodes (sharp), is at least 200 px and not enormous.
2. Writes **WebP (q86) and AVIF (q70)** at widths 480 / 960 / 1600 / 2400 (never upscaled; small originals get their own largest width).
3. Makes a 20 px blur placeholder (base64 WebP).
4. Returns `{ files: [{ width, webp, avif }], width, height, blurDataURL }`, which is stored inside the product's variant `images[]`.

`storage.ts` chooses where bytes go via `STORAGE_PROVIDER`: **local** (`server/uploads`, served at `/uploads`) or **cloudinary** (uploaded as raw files; the database stores full `https://res.cloudinary.com/...` URLs). The rest of the app only sees the `StorageProvider` interface (`save`, `remove`, `removePrefix`).

### 4.7 Scripts (`src/scripts`, run with `npx tsx`)

| Script | What it does |
|---|---|
| `asset-parser.ts` | Library: reads photo filenames (`Zipper_Sweatshirt_black_live1.jpg`), detects category, colour and main/live, groups into Product, Colour, Images, and flags oddities |
| `import-assets.ts` | `npx tsx src/scripts/import-assets.ts ../sweater_photo` prints the report (dry run). With `--optimize` converts, uploads and **seeds** categories and products (resets stock). With `--photos-only` only swaps photos into existing products |
| `seed-cloudinary.ts` | `npm run seed:cloudinary`: friendly wrapper for the above, forces Cloudinary, tests the login, shows the target database, asks "yes". `-- --photos-only` and `-- --yes` supported |
| `seed-admin.ts` | `npx tsx src/scripts/seed-admin.ts you@mail.com "Name"`: creates **or resets** the owner, prints a random password once, clears lockout |
| `migrate-categories.ts`, `seed-copy.ts` | One-off migrations already applied (see section 12) |

### 4.8 Entry points
- `server.ts`: connect to MongoDB, then `listen(PORT)` (Render, VPS, local).
- `serverless.ts`: Vercel handler; creates the app once and caches the DB connection, answers `503` JSON if the database is down.

---

## 5. Frontend (`client/`)

### 5.1 Boot sequence
`index.html` (fonts preload, early theme script to avoid a flash, Cloudinary preconnect) loads `src/main.tsx`, which renders `<Providers><AppRouter/></Providers>`.

- **`app/providers.tsx`**: React Query client (admin 401 sends you back to sign-in), `MotionConfig reducedMotion="user"`, Lenis smooth scroll (off for reduced motion), theme sync, toasts, global error boundary.
- **`app/router.tsx`**: every page is **lazy-loaded** (`React.lazy`), so the first visit downloads only what it needs. Routes: `/`, `/shop`, `/product/:slug`, `/cart`, `/checkout`, `/order/:orderNumber`, `/track`, `/wishlist`, `/design`, 404, and `/admin/*` behind `RequireAdmin`.
- **`app/layouts/StoreLayout.tsx`**: announcement ticker, dark sticky header (logo, nav, search, theme toggle, cart with count), footer, mobile bottom nav, floating chat button, cart drawer, search overlay, hover cursor label.
- **`app/layouts/AdminLayout.tsx`**: dark sidebar (becomes a slide-over on phones), pending-orders badge with 30-second polling, sign out.

### 5.2 State: where each piece of data lives

| Data | Where | Notes |
|---|---|---|
| Products, categories, settings | TanStack Query (`features/catalog/api.ts`, `shared/hooks/useSettings.ts`) | Cached; product pages start from the already-loaded list (no skeleton) |
| Cart | Zustand `features/cart/store.ts`, saved in `localStorage` (`so-cart`) | Lines keyed by `productId|colour|size`, max quantity 10, undo support, merge on edit |
| Wishlist, recently viewed | Zustand `features/wishlist/store.ts` (`so-wishlist`, `so-recent`) | |
| Theme | Zustand `shared/hooks/useTheme.ts` (`so-theme`) | `system`, `light` or `dark` |
| Saved checkout details | `localStorage` key `so-customer` | Name, phone, address prefilled next time |
| Last order | `sessionStorage` `so-last-order` | So the confirmation page survives a refresh |
| Admin session | httpOnly cookies (not readable by JS) + query `['admin','me']` | |

### 5.3 Talking to the API: `shared/lib`
- **`config.ts`**: `API_BASE` and `ASSET_BASE` (from `VITE_API_URL` / `VITE_ASSET_URL`, defaulting to the live Render API).
- **`apiClient.ts`**: `api.get/post/put/patch/del`. Unwraps `{success, data, meta}`, throws `ApiError`, sends cookies **only** for `/admin` and `/auth` calls, and on an admin 401 tries `/auth/refresh` once. `assetUrl()` turns stored paths into full URLs.
- **`formatPrice.ts`**: `৳1,890` and the client-side copy of the totals maths (display only).
- **`districts.ts`**: copy of the server list (keep in sync). **`shrinkImage.ts`**: shrinks photos in the browser before upload. **`cn.ts`**: class-name merger.

### 5.4 Features (`src/features/<name>`)

| Feature | Main files | What it does |
|---|---|---|
| `home` | `HomePage`, `HangerRack`, `DragScroll` | Dark hero stage with a floating mirror-framed photo, **the Rack** (`HangerRack`: a braided gold-and-navy rope with walnut-and-brass hangers that glide continuously right to left, swing like pendulums when they start, stop or are dragged, and mirror-reflect; Pause/Play, arrows and drag; each hanger links to its product), category tiles with 3D tilt, dark lookbook, brand story, trust row, recently viewed |
| `catalog` | `ShopPage`, `components/ProductCard`, `api.ts`, `types.ts` | Filters (colour, size, price) synced to the URL, sort, load more, mobile filter sheet. Card: colour swatches, quick add, hover photo (downloaded only on hover), wishlist |
| `product` | `ProductPage`, `gallery/ZoomViewer`, `gallery/Lightbox`, `FitFinder`, `SizeGuide`, `flip.ts`, `preload.ts` | Product page, Studio/On-body toggle, stock-aware sizes, fit finder, WhatsApp order, JSON-LD for SEO. `ZoomViewer`: hover lens at 2.5x and swipe on phones. `Lightbox`: wheel/pinch/double-tap zoom, pan, keyboard, swipe. `flip.ts`: card-to-page photo animation |
| `cart` | `CartDrawer`, `CartPage`, `CartLine`, `CartSummary`, `useCartLines.ts`, `store.ts` | Cart UI. `useCartLines` joins cart lines with live catalogue prices and stock |
| `checkout` | `CheckoutPage`, `ConfirmationPage`, `schema.ts` | One-page COD checkout (React Hook Form + Zod, mirrors the server rules), animated confirmation |
| `order-tracking` | `TrackPage` | Order number + phone, step timeline |
| `wishlist` | `WishlistPage`, `store.ts` | Saved items |
| `search` | `SearchOverlay` | Debounced instant search overlay (opened from the header) |
| `design` | `DesignPreview`, `NotFound` | `/design` component gallery; the 404 page (`HomeShell.tsx` there is unused, see 12) |
| `admin` | see 5.5 | The whole admin panel |

### 5.5 Admin panel (`features/admin`)
`api.ts` (current-admin query, settings query, CSV download helper, error helpers), `ui.tsx` (admin look: cards, tables, status badges, pagination, toggle).

| Folder | Screen |
|---|---|
| `auth/LoginPage`, `auth/RequireAdmin` | Sign-in; route guard that redirects when not signed in |
| `dashboard/DashboardPage` | KPI cards, revenue bar chart (+ table view), top products, low stock, latest orders |
| `orders/OrdersPage`, `OrderDetailPage`, `useOrderAlerts.ts` | List with status tabs, search, dates, bulk actions, CSV; detail with status change, edits, invoice; 30-second new-order beep |
| `products/ProductsPage`, `ProductEditPage`, `VariantEditor` | Product list; editor; per-colour stock grid, drag-drop photo upload, drag to reorder, main/live |
| `categories/CategoriesPage` | CRUD, cover upload, reorder |
| `customers/CustomersPage` | Customers by phone with order history |
| `settings/SettingsPage` | All store settings |
| `admins/AdminsPage` | Change password; owner manages staff |

### 5.6 Design system (`shared/ui`, `styles/globals.css`)
- **Look: "Sapphire Noir & Platinum".** Deep navy, chrome-silver mirror glass, polished gold (the logo's gold) as the single warm accent; light mode is a cool silver-pearl. `.stage` = a dark atmospheric surface that stays dark in both themes (hero, rack, lookbook, footer). `.glass` / `.mirror-edge` = frosted mirror glass; `.sheen` = light sweep on hover; `.gold-text` / `.btn-gold` = polished gold; `.rope` = the braided rope, `.bezel` = the polished brass picture frame, `.chrome-text` / `.chrome-rule` = brushed platinum; `<Tilt>` (in `motion.tsx`) = 3D tilt with moving glare; `<ReflectImg>` (in `Pic.tsx`) = mirror reflection under a photo. All of it is switched off for reduced motion and touch where it needs a mouse.
- **Tokens** (`globals.css`, Tailwind `@theme`): brand colours `ink`, `charcoal`, `midnight`, `bone`, `paper`, `stone`, `brass`, `gold-hi`, `gold-lo`, `emerald`, `oxblood`, plus **semantic** colours (`bg`, `surface`, `fg`, `muted`, `line`, `accent`, `danger`) that switch for light/dark. Admin forces the light palette (`.force-light`). Fonts: Fraunces (headlines), Manrope (body). Utilities: `label-caps`, `display-xl/lg/md`, `numeral`, `hairline`, `tap` (44 px targets), `pb-safe`, film `grain`. Contrast was checked for WCAG AA.
- **Components**: `Button`, `Field` (Input/Textarea/Select), `Badge`, `Skeleton`, `Swatch`, `Dialog`, `Sheet` (drawers), `Toast`, `ErrorState`, `ErrorBoundary`, `Logo`, `Portal`, `ThemeToggle`, `Pic` (responsive photo with blur-up), `motion.tsx` (Reveal wipe, Settle, SplitLines, Magnetic, hover cursor label).
- **Hooks** (`shared/hooks`): `useFocusTrap` (modals), `useMediaQuery` (+ desktop and reduced-motion helpers), `useSeo` (title, meta, JSON-LD), `useSettings`, `useTheme`.

### 5.7 How photos are shown (`Pic.tsx`)
Builds `<picture>` with AVIF then WebP `srcset` from the stored widths, a `sizes` hint per place, a fixed aspect ratio (no layout shift), a blurred placeholder until loaded, `loading="lazy"` below the fold and `fetchpriority="high"` for the hero.

---

## 6. Request flows, end to end

**A customer places an order**
1. Product page: pick colour and size, Add to cart (Zustand + localStorage).
2. `/checkout`: form validated by Zod; district decides the delivery fee shown.
3. `POST /api/v1/orders` with product ids, colour, size, quantity and customer data only.
4. Server: validate (strict), reserve stock atomically, price from the database, totals, order number, save, return the order.
5. Browser: clears the cart, stores the order in `sessionStorage`, opens `/order/SO-xxxxx`.
6. Admin sees it (badge and beep within 30 s).

**Admin signs in**
1. `POST /auth/login`: password checked with bcrypt, lockout counters updated, two httpOnly cookies set.
2. Every `/admin/*` request carries the cookie; `requireAuth` verifies it. If the access token expired the client calls `/auth/refresh` once, then retries.
3. A 401 that cannot be refreshed clears the session and returns to the sign-in page.

**Admin uploads a photo**
1. The browser shrinks it (`shrinkImage`), sends multipart to `/admin/products/:id/variants/:vid/images`.
2. Server: multer (type/size) then `processImage` (4 widths, WebP+AVIF, blur) then storage (disk or Cloudinary) then the variant's `images[]` saved, main photo first and live photos numbered.

**Local development against the live API**: Vite proxies `/api` to Render (`vite.config.ts`), drops the `Secure` cookie flag for plain `http://localhost`, so admin login works from `localhost:5173`.

---

## 7. Configuration and environment variables

**`server/.env`** (validated in `config/env.ts`)

| Variable | Meaning |
|---|---|
| `NODE_ENV`, `PORT` | Environment, port (4000) |
| `MONGODB_URI` | Atlas connection string including `/soul_outfits` |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | 32+ characters each, different |
| `CLIENT_ORIGINS` | `*` or a comma-separated list of site URLs |
| `SITE_URL` | Public storefront URL (always allowed; used by the sitemap) |
| `COOKIE_SECURE`, `COOKIE_SAMESITE` | `true`/`lax` in production with the Netlify proxy; `none` only for cross-site setups |
| `STORAGE_PROVIDER` | `local` or `cloudinary` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (or `CLOUDINARY_URL`) | Required for `cloudinary` |
| `UPLOAD_DIR`, `PUBLIC_BASE_URL` | Local photo folder; this API's public URL |

**`client/.env`**: `VITE_API_URL` (`/api/v1` to go through the dev/Netlify proxy), `VITE_ASSET_URL` (empty with the proxy), `VITE_SITE_URL` (for canonical/Open Graph), optional `DEV_API_TARGET` (where the dev proxy forwards; default the live API). Values are read when Vite starts/builds.

Other config files: `client/vite.config.ts` (dev proxy, chunk splitting, font preload plugin), `client/public/_redirects` (Netlify `/api` proxy + SPA fallback), `client/public/robots.txt`, `netlify.toml`, `render.yaml`.

---

## 8. Security model
- **Prices and stock** are server-side only; strict Zod input rejects unknown fields.
- **Auth**: bcrypt cost 12, httpOnly cookies, short access token, refresh with `tokenVersion` revocation, lockout after 5 failures, rate limits on login and orders.
- **Roles**: owner vs staff (`requireRole`).
- **Input**: Zod on every route, Mongo-operator stripping, `hpp`, 100 KB JSON limit.
- **Uploads**: type, size and "really an image" checks.
- **Output**: invoice HTML is escaped; CSV neutralises `=`, `+`, `-`, `@` cells; `helmet` headers.
- **CORS**: wildcard mode never allows cookies; list mode blocks unknown origins; the server refuses `*` together with `SameSite=None`.
- **Secrets** live only in `.env` files and the host dashboards (git-ignored). Rotate anything ever pasted in chat.

## 9. Tests and quality tooling
- **Server** (`server/tests`, `cd server && npm test`): Vitest + Supertest on an isolated database `soul_outfits_test` that is dropped afterwards. `orders.test` (price tampering rejected, out of stock 409 with rollback, phone validation, tracking), `admin.test` (login/lockout/cookies, role guards, product admin, order lifecycle with stock restore, bulk status, CSV and invoice safety), `pricing.test`.
- **Client** (`client/tests`, `cd client && npm test`): price utilities, cart store behaviour, checkout validation and the fit finder.
- **Lint/format**: `npm run lint`; Husky runs `lint-staged` (ESLint on staged `.ts/.tsx`) on commit.
- **Typecheck**: `npx tsc --noEmit` (server), `npx tsc -b` (client).

## 10. Deploy files

| File | Used by |
|---|---|
| `render.yaml` | Render (API): service settings and env var names |
| `server/Dockerfile`, `.dockerignore` | VPS or any container host |
| `netlify.toml` | Netlify: build command, publish folder, headers, `VITE_API_URL=/api/v1` |
| `client/public/_redirects` | Netlify: proxies `/api`, `/uploads`, `/sitemap.xml` to Render, then SPA fallback |
| `vercel.json`, `vercel.classic.json`, `api/index.js`, `client/vercel.json` | Vercel only (see `08`); ignored by Netlify/Render |

Full steps: `07-free-deployment.md` (Netlify + Render) and `08-vercel-deployment.md`.

## 11. Recipes: how to change common things

| I want to... | Do this |
|---|---|
| Change a price, stock, text, colour, photo | Admin panel, Products (no code) |
| Change delivery charges, sizes, size chart, fit rules, hero photo | Admin panel, Settings |
| Add a new product | Admin, Products, New product, then add colour and photos |
| Add another size (for example XXL) | Admin, Settings, Sizes; then set stock per colour |
| Change brand colours | `client/src/styles/globals.css` (`@theme` tokens and the `:root` / `.dark` / `.stage` blocks); check contrast |
| Change the rack (speed, items, look) | `client/src/features/home/HangerRack.tsx` (`BASE_SPEED` px/s, slot width, pendulum spring constants in the animation loop) |
| Change the home page layout | `client/src/features/home/HomePage.tsx` |
| Change the logo | Replace `client/public/logo-sm.png`, `logo-sm.webp`, `logo.png`, `og.png`; keep the aspect ratio in `shared/ui/Logo.tsx` (`RATIO`) |
| Add an API endpoint | New/edit module in `server/src/modules/<x>`: `schema` (Zod), `service`, `controller`, `routes`; mount the router in `server/src/app.ts` |
| Add a field to products | `product.model.ts`, `product.schema.ts`, the admin editor (`ProductEditPage.tsx`) and `catalog/types.ts` |
| Add a storefront page | New folder in `client/src/features`, add a lazy route in `app/router.tsx`, link it from `StoreLayout` |
| Add an admin screen | Page in `features/admin/<x>`, route under `/admin` in `router.tsx`, link in `AdminLayout` |
| Change photo quality or sizes | `server/src/modules/uploads/image.service.ts` (`WIDTHS`, WebP/AVIF quality), then `npm run seed:cloudinary -- --photos-only` |
| Point the site at another API | `client/public/_redirects` (Netlify) and `DEV_API_TARGET` / `VITE_API_URL` |
| Reset the admin password | `cd server && npx tsx src/scripts/seed-admin.ts you@mail.com "Name"` |
| Re-seed the demo catalogue (resets stock!) | `cd server && npm run seed:cloudinary` |

## 12. Legacy and one-off files
These are safe to ignore (or delete):
- `client/src/features/design/HomeShell.tsx`: early placeholder home page, no longer used.
- `client/README.md`: the default Vite template readme.
- `server/src/scripts/migrate-categories.ts`, `seed-copy.ts`: one-time data migrations that were already applied.
- `vercel.json`, `vercel.classic.json`, `api/index.js`, `client/vercel.json`, `server/src/serverless.ts`: only matter if you deploy on Vercel.
- `sweater_photo/`: original photos; only needed to re-run the import scripts.

## 13. Glossary

| Term | Meaning |
|---|---|
| COD | Cash on Delivery: the customer pays the courier |
| Variant | One colour of a product, with its own photos and stock per size |
| Main / Live photo | Main = studio shot; live = worn photo (shown under "On body") |
| Slug | URL-friendly name, for example `zipper-sweatshirt` |
| Order number | Human code like `SO-24101` |
| Soft delete | Product hidden (`deletedAt`) but kept so old orders still refer to it |
| Workspace | npm feature: `client` and `server` in one repo sharing one lockfile |
| Proxy rule | Netlify/Vite forwarding `/api/...` to Render so the browser sees one site |
| Seed | Fill the database with starting data |
| httpOnly cookie | A cookie JavaScript cannot read (used for the admin session) |
