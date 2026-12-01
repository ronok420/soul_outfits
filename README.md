# Soul Outfits

Premium menswear store for Bangladesh. Cash on Delivery, no online payment. Monorepo:

| Folder | What | Stack |
|---|---|---|
| `client/` | Storefront + admin panel (`/admin`) | React, Vite, TypeScript, Tailwind v4, TanStack Query, Zustand, motion |
| `server/` | REST API (`/api/v1`) | Node 22, Express 5, TypeScript, MongoDB/Mongoose, Zod |

The server recalculates every price and total from the database at order time and decrements stock atomically. Nothing the browser sends about money is trusted.

## Documentation
Detailed guides are in [`docs/`](docs/):
0. [Codebase guide, A to Z](docs/09-codebase-guide.md) (start here to understand the code)
1. [Getting started and troubleshooting](docs/01-getting-started.md) (how to run, all scripts, the Atlas connection error)
2. [Architecture](docs/02-architecture.md)
3. [Storefront features](docs/03-storefront-features.md)
4. [Admin panel and admin login](docs/04-admin-panel.md)
5. [API reference](docs/05-api-reference.md)
6. [Deploy summary](docs/06-deploy.md)
7. [Free deployment, full guide](docs/07-free-deployment.md)
8. [Deploy everything on Vercel](docs/08-vercel-deployment.md)

## Run it locally

```bash
npm install                              # installs both workspaces
cp server/.env.example server/.env       # then fill in MONGODB_URI and the two JWT secrets
cp client/.env.example client/.env
npm run dev:server                       # http://localhost:4000/api/v1/health
npm run dev:client                       # http://localhost:5173
```

Generate secrets with `openssl rand -hex 32`. **Never commit `.env`.**

### MongoDB Atlas
Atlas only accepts connections from IPs on its allow list. If the server fails with *"Could not connect to any servers in your MongoDB Atlas cluster"*, your IP changed (home/mobile internet does this). Fix: Atlas, **Network Access, Add IP Address, Add Current IP**. For a deployed API, add the host's outbound IPs or (less safe) `0.0.0.0/0` and rely on the DB password.

### First-time data

```bash
cd server
npx tsx src/scripts/import-assets.ts ../sweater_photo              # dry run: shows the parsed report
npx tsx src/scripts/import-assets.ts ../sweater_photo --optimize   # optimise photos + seed (safe to re-run, upserts)
npx tsx src/scripts/seed-admin.ts you@example.com "Your Name"      # creates the owner, prints a random password ONCE
```
After that, manage everything from **/admin**: products, prices, photos, colours, per-size stock, categories, delivery charges, sizes, size chart, fit-finder rules, hero photo, contact numbers.

Photo naming the importer understands: `Zipper_Sweatshirt_black.png` (studio/main) and `Zipper_Sweatshirt_black_live1.jpg`, `_live2` (on body). Single-letter colour codes (`b`, `g`) are mapped in `server/src/scripts/asset-parser.ts` and flagged in the report.

## Tests

```bash
cd server && npm test     # Vitest + Supertest. Uses an isolated DB named soul_outfits_test (dropped afterwards)
cd client && npm test     # Vitest: cart math, price utils, checkout validation, fit finder
```
Server tests cover price tampering (rejected), out-of-stock (409, stock untouched, multi-line rollback), auth lockout, role guards, status flow with stock restore, CSV formula neutralising and HTML escaping in the invoice.

## Environment variables

**server/.env**

| Var | Notes |
|---|---|
| `MONGODB_URI` | Atlas connection string with a database name, e.g. `...mongodb.net/soul_outfits` |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | 32+ chars each, different |
| `CLIENT_ORIGINS` | Comma-separated storefront URLs allowed by CORS |
| `COOKIE_SECURE`, `COOKIE_SAMESITE` | Dev: `false` / `lax`. Production with separate domains: `true` / `none` |
| `STORAGE_PROVIDER` | `local` (dev, writes to `server/uploads`) or `cloudinary` (production) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | From cloudinary.com, Settings, API Keys (required for `cloudinary`). `CLOUDINARY_URL=cloudinary://KEY:SECRET@CLOUD` also works instead of the three |
| `SITE_URL` | Public storefront URL, used by `/sitemap.xml` |

**client/.env**: `VITE_API_URL` (API base, ends in `/api/v1`), `VITE_ASSET_URL` (API origin for `/uploads` when using local storage), `VITE_SITE_URL` (storefront URL for Open Graph/canonical).

## Deploy

Full free-hosting walkthrough: [docs/07-free-deployment.md](docs/07-free-deployment.md). The short version follows.

Order: database, API, storefront, then wire CORS.

1. **MongoDB Atlas**: create a free cluster, a database user, and allow the API host in Network Access.
2. **Image storage**: local disk is wiped on most hosts, so use Cloudinary. Create a free account and copy the cloud name, API key and API secret (Settings, API Keys) into `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
3. **API on Render** (or any Node host/VPS): New, Blueprint, point at this repo (`render.yaml` is included), or create a Web Service with root `server`, build `npm ci --include=dev && npm run build`, start `npm start`, health check `/api/v1/health`. Set the env vars above. Use `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`, `STORAGE_PROVIDER=cloudinary`. VPS alternative: `server/Dockerfile`.
4. **Seed production** from your machine, pointing `server/.env` at the production Atlas and Cloudinary (photos are uploaded to Cloudinary, not the API disk):
   ```bash
   STORAGE_PROVIDER=cloudinary npx tsx src/scripts/import-assets.ts ../sweater_photo --optimize
   npx tsx src/scripts/seed-admin.ts you@example.com "Your Name"
   ```
5. **Storefront on Vercel** (or Netlify): import the repo, Root Directory `client`, framework Vite, build `npm run build`, output `dist`. Set `VITE_API_URL`, `VITE_ASSET_URL` (the API origin), `VITE_SITE_URL`. `vercel.json` / `public/_redirects` handle SPA routing and cache headers.
6. **Back to the API**: set `CLIENT_ORIGINS` and `SITE_URL` to the storefront URL, redeploy.
7. **SEO**: edit the `Sitemap:` line in `client/public/robots.txt` to your domain. The API serves a live `/sitemap.xml`; to ship a static one instead run `SITE_URL=https://yourdomain API_URL=https://api.yourdomain/api/v1 npm run sitemap --workspace client` before building.
8. **Custom domains**: the storefront and the API can share a parent domain (`shop.example.com`, `api.example.com`); keep `COOKIE_SAMESITE=none` unless they are the same site.

Free-tier note: Render's free web service sleeps when idle, so the first request after a quiet period is slow. A paid instance or a VPS avoids it.

## Security notes
Helmet, CORS allow-list, rate limits (orders, login), account lockout after 5 failed logins, bcrypt (cost 12), httpOnly cookies, Zod on every input, a NoSQL-operator stripper (Express 5 compatible), upload type/size/decodability checks, CSV formula neutralising, HTML-escaped invoices. Rotate any credential that was ever pasted into a chat or ticket.
