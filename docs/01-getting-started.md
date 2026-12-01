# 1. Getting started: how to run everything

## Requirements
- Node.js 22 (`node -v`), npm 10+
- A MongoDB Atlas cluster (free tier is fine)

## One-time setup
```bash
cd soul_outfits
npm install                          # installs client + server together
cp server/.env.example server/.env   # then edit it (see below)
cp client/.env.example client/.env
```
Edit `server/.env`:
```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/soul_outfits?retryWrites=true&w=majority
JWT_ACCESS_SECRET=<run: openssl rand -hex 32>
JWT_REFRESH_SECRET=<run: openssl rand -hex 32>
```
`client/.env` works as copied for local development.

## Run it (two terminals)
| What | Command (from `soul_outfits/`) | Opens |
|---|---|---|
| Backend API | `npm run dev:server` (or `cd server && npm run dev`) | http://localhost:4000/api/v1/health |
| Frontend | `npm run dev:client` (or `cd client && npm run dev`) | http://localhost:5173 |
| Both at once | `npm run dev` | both of the above |

Admin panel: http://localhost:5173/admin (see `04-admin-panel.md`).
Design system preview: http://localhost:5173/design

## Live backend or local backend?
The client now talks to the **live backend** (`https://soul-outfits.onrender.com`) by default. This is set in `client/.env`:
```
VITE_API_URL=https://soul-outfits.onrender.com/api/v1
VITE_ASSET_URL=https://soul-outfits.onrender.com
# local backend: comment the two lines above, uncomment these, restart `npm run dev:client`
# VITE_API_URL=http://localhost:4000/api/v1
# VITE_ASSET_URL=http://localhost:4000
```
With the live backend you do not need to run `npm run dev:server`. You do then edit the **live** database (real orders and stock).
`VITE_*` values are read when the client starts or builds, so restart `npm run dev:client` after changing them. On Netlify the same two values are set in `netlify.toml`.

**Admin login on a different domain than the API** (for example `localhost:5173` or `yoursite.netlify.app` calling `soul-outfits.onrender.com`): the store pages work with `CLIENT_ORIGINS=*`, but the admin panel needs cookies across sites. On Render set `CLIENT_ORIGINS` to the exact site address(es), comma separated (for example `http://localhost:5173,https://yoursite.netlify.app`), `COOKIE_SAMESITE=none` and `COOKIE_SECURE=true`. Browsers that block third-party cookies (Safari, Brave) can still refuse it; the Netlify `/api` proxy in `docs/07` avoids that.

## All scripts
**Backend (`cd server`)**
| Command | Does |
|---|---|
| `npm run dev` | API with auto-reload |
| `npm run build` then `npm start` | Production build and run |
| `npm test` | Server tests (isolated test database, dropped afterwards) |
| `npx tsx src/scripts/import-assets.ts ../sweater_photo` | Dry run: prints the photo report |
| `npx tsx src/scripts/import-assets.ts ../sweater_photo --optimize` | Optimise photos and seed products (re-runnable) |
| `npm run seed:cloudinary` | **One command**: checks your Cloudinary login, uploads all product photos to Cloudinary and seeds the 3 categories/products into the database in `MONGODB_URI` (asks "yes" first; add `-- --yes` to skip the question) |
| `npm run seed:cloudinary -- --photos-only` | Re-encodes and re-uploads the photos with the current (smaller) settings and swaps them into the **existing** products. Stock, prices, texts and flags are not touched. Needs the originals in `sweater_photo/` (restore them with `git checkout acffff6 -- sweater_photo`) |
| `npx tsx src/scripts/seed-admin.ts you@mail.com "Name"` | Create or **reset** the owner admin, prints a new random password once |

**Frontend (`cd client`)**
| Command | Does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build into `client/dist` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Client tests (cart, prices, checkout validation, fit finder) |
| `npm run sitemap` | Generate `public/sitemap.xml` (needs `SITE_URL`, `API_URL`) |

**Root:** `npm run lint`, `npm run build`, `npm test`.

## Troubleshooting

### "Could not connect to any servers in your MongoDB Atlas cluster" / "SSL alert number 80 / tlsv1 alert internal error"
This is the Atlas **IP allow list**. Atlas closes the connection of any IP it does not know, and Node reports it as a TLS error. Your internet IP changes (home and mobile networks do this), so it can start failing overnight.

Fix:
1. Find your current IP: `curl https://api.ipify.org`
2. Atlas dashboard, your project, **Security, Network Access**, **Add IP Address**, **Add Current IP Address**, Confirm. Wait about 1 minute until the status is *Active*.
3. Restart `npm run dev` in `server/`.

For development you can allow `0.0.0.0/0` ("Allow access from anywhere") so it never breaks again. That is fine only while the database password is strong and the data is not sensitive. Remove it before real customers use the store.

Other causes if the IP is already allowed: wrong password in `MONGODB_URI` (special characters need URL-encoding, e.g. `@` becomes `%40`), cluster paused (Atlas pauses free clusters after inactivity, click Resume), or a VPN/firewall blocking port 27017.

### Port already in use
`Error: listen EADDRINUSE :::4000`: another server is running. `pkill -f "tsx src/server.ts"` or change `PORT` in `server/.env`.

### Admin says "Invalid email or password"
Run the reset: `cd server && npx tsx src/scripts/seed-admin.ts roo00it00@gmail.com Owner`. It prints a new password.
After 5 wrong tries the account locks for 15 minutes. The reset script also clears the lock.

### Product images do not show
The API serves photos from `server/uploads`. Keep the API running, and keep `VITE_ASSET_URL=http://localhost:4000` in `client/.env`.
