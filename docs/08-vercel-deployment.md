# 8. Deploy frontend AND backend on Vercel (step by step)

The whole store (React site + Express API) runs as **one Vercel project**:
- the storefront and admin are static files,
- the API runs as a **serverless function** (`api/index.js`, which loads the compiled `server/`),
- database: MongoDB Atlas, photos: Cloudinary.

There is **no sleeping server**. Because the site and the API share one domain, login cookies work in every browser and no CORS setup is needed.

---

## READ THIS FIRST: is it allowed, and what changes

**1. Vercel's free plan ("Hobby") is for personal, non-commercial projects only.** A shop that takes orders is commercial. Using Hobby for it breaks Vercel's terms and the project can be paused. To run a real store on Vercel you need the paid **Pro** plan (currently about US$20 per month per member; check vercel.com/pricing). If you want to stay at zero cost for a real shop, use [07-free-deployment.md](07-free-deployment.md) (Netlify + Render, or an Oracle server) instead. Use Hobby here only for testing, a demo, or a non-commercial project. Re-check Vercel's current terms before launching.

**2. Serverless limits that affect this store (already handled in the code):**

| Limit | What it means | How it is handled |
|---|---|---|
| Request bodies are limited to about 4.5 MB | A big camera photo cannot be uploaded to the API | The admin panel shrinks every photo in your browser to 2400 px / under 3.5 MB before uploading (`client/src/shared/lib/shrinkImage.ts`) |
| Functions are time-limited | Converting a photo to WebP/AVIF takes several seconds | `vercel.json` allows up to 60 s (`maxDuration`) |
| No permanent disk | Photos cannot be saved on the server | **Cloudinary is required** (`STORAGE_PROVIDER=cloudinary`). The API refuses to start on Vercel without it |
| Each request can run on a different instance | In-memory rate limits are per instance, so the "10 orders per 10 minutes" and login rate limits are weaker | Account lockout (5 wrong passwords, stored in the database) still works. Atlas and Vercel firewall rules can add more |
| Database connections | A new connection per request would exhaust Atlas Free | The connection is cached across requests and capped at 3 per instance |
| Cold start | The first request after a quiet period takes about 1 to 3 s extra | Much better than Render's 30 to 60 s sleep |

Do big photo batches (the first product import) from your own computer with the import script, as in step 6. Use the admin panel for adding or replacing a few photos.

---

## Step 1: Atlas (database), 5 minutes
1. mongodb.com/atlas: create a project, a **free M0 cluster** (region near Bangladesh: Mumbai or Singapore).
2. **Database Access, Add New Database User**: username `soul_prod`, a long generated password, role *Read and write to any database*.
3. **Network Access, Add IP Address, Allow access from anywhere (`0.0.0.0/0`)**. Vercel functions do not have fixed IP addresses, so this is required. The long password and TLS protect the database. Never reuse that password.
4. **Connect, Drivers, Node.js**: copy the string and add the database name:
   ```
   mongodb+srv://soul_prod:<PASSWORD>@cluster0.xxxxx.mongodb.net/soul_outfits?retryWrites=true&w=majority
   ```
   URL-encode special characters in the password (`@` becomes `%40`).

## Step 2: Cloudinary (photos), 3 minutes
1. cloudinary.com, create a free account.
2. Dashboard, **API Keys**, copy the **API environment variable**: `cloudinary://<key>:<secret>@<cloud-name>`. This is your `CLOUDINARY_URL` (secret).

## Step 3: Put the project on GitHub
```bash
cd ~/Documents/ronoks-lab/xephyr-labs/soul_outfits
git init && git add -A
git status          # check: no .env, no node_modules, no server/uploads
git commit -m "Soul Outfits"
git branch -M main
# create an empty PRIVATE repo on github.com, then:
git remote add origin https://github.com/<you>/soul-outfits.git
git push -u origin main
```

## Step 4: Create the Vercel project
1. vercel.com, sign in with GitHub, **Add New, Project**, import the repo.
2. **Root Directory: leave it as the repository root** (`./`). Do not select `client` or `server`.
3. **Framework Preset: Other.** Do not change the build settings: they come from `vercel.json` (build both apps, serve `client/dist`, run `api/index.js` as the API).
4. Open **Environment Variables** and add all of these (for *Production*, *Preview* and *Development*):

| Key | Value |
|---|---|
| `MONGODB_URI` | the Atlas string from step 1 |
| `JWT_ACCESS_SECRET` | 64 random hex characters (run `openssl rand -hex 32`) |
| `JWT_REFRESH_SECRET` | a different 64 hex characters |
| `STORAGE_PROVIDER` | `cloudinary` |
| `CLOUDINARY_URL` | from step 2 |
| `COOKIE_SECURE` | `true` |
| `COOKIE_SAMESITE` | `lax` |
| `CLIENT_ORIGINS` | `https://<project-name>.vercel.app` (your production URL, no trailing slash; add your custom domain too, comma separated, when you have one) |
| `SITE_URL` | the same production URL |
| `VITE_API_URL` | `/api/v1` |
| `VITE_ASSET_URL` | *(empty)* |
| `VITE_SITE_URL` | the same production URL |

   Notes: Vercel also provides `VERCEL_URL` and `VERCEL_PROJECT_PRODUCTION_URL` automatically, and the API allows those hosts too. If you do not know the final URL yet, deploy once, copy the URL Vercel shows, then add it here and **redeploy**. Leave `VITE_ASSET_URL` empty (Cloudinary photos use full URLs).
5. Click **Deploy** and wait for the build (about 2 to 4 minutes).

## Step 5: Check that the API is alive
Open `https://<project-name>.vercel.app/api/v1/health`. Expected:
```json
{"success":true,"data":{"status":"ok","db":true,"time":"..."}}
```
- `503 DB_UNAVAILABLE`: Atlas rejected the connection. Check `0.0.0.0/0` in Network Access, the password and that the URI has `/soul_outfits`.
- `404` or the home page appears at `/api/v1/health`: the build ignored `vercel.json`. Confirm *Root Directory* is the repository root and *Framework Preset* is Other, then redeploy.
- Build fails: open the failed deployment, read the log. Common causes: a missing environment variable (the API names it), or a TypeScript error from a local edit (run `npm run build --workspace server` locally first).

## Step 6: Load products and the admin account (from your computer)
Run this once, pointed at the production database and Cloudinary. Your computer is far faster than a serverless function.

```bash
cd ~/Documents/ronoks-lab/xephyr-labs/soul_outfits/server
# temporary file, never commit it:
cat > .env.production <<'ENV'
NODE_ENV=production
MONGODB_URI=<production Atlas string>
JWT_ACCESS_SECRET=<same value as on Vercel>
JWT_REFRESH_SECRET=<same value as on Vercel>
STORAGE_PROVIDER=cloudinary
CLOUDINARY_URL=<cloudinary string>
ENV
set -a; source .env.production; set +a
npx tsx src/scripts/import-assets.ts ../sweater_photo --optimize     # several minutes; uploads photos to Cloudinary
npx tsx src/scripts/seed-admin.ts you@example.com "Your Name"         # prints the admin password ONCE, save it
rm .env.production
```
(The first command needs your current IP to be allowed in Atlas, which `0.0.0.0/0` already covers.)

## Step 7: Test the live store
1. `https://<project>.vercel.app` shows the home page with photos.
2. Open a product, change colour/size, add to cart, **place a test order** (cash on delivery).
3. `https://<project>.vercel.app/admin`, sign in. Check the order, then set it to **Cancelled** (stock returns).
4. In admin, **Account & team, change your password**.
5. In admin **Settings**: delivery charges, WhatsApp number, announcement. In **Products**: real stock and fabric text.
6. Try adding one photo in admin (Products, a colour, drop a photo). It should work in under a minute.

## Step 8: Custom domain (optional, domain itself costs money)
Vercel, project, **Settings, Domains, Add**, follow the DNS instructions. Then:
1. Add the new domain to `CLIENT_ORIGINS` (comma separated with the old one) and set `SITE_URL` and `VITE_SITE_URL` to it.
2. Edit `client/public/robots.txt`: put the domain in the `Sitemap:` line, commit, push.
3. Redeploy (any push to `main` redeploys automatically).

## Updating the site later
`git push` to `main`. Vercel rebuilds and deploys. Pull requests get their own preview URLs (the API accepts those hosts too).

## Going live checklist
- [ ] You are on a plan that allows commercial use (Pro), or you accept the risk for a test.
- [ ] `/api/v1/health` has `"db": true`.
- [ ] Test order placed and cancelled; stock correct.
- [ ] Admin password changed; the production database password differs from the one used locally.
- [ ] The local Atlas password you pasted in chat earlier is rotated.
- [ ] Real stock, fabric text, WhatsApp number, delivery charges set in admin.
- [ ] `robots.txt` updated; `/sitemap.xml` opens.
- [ ] Backup taken (below).

## Backups (monthly)
Atlas Free has no automatic backups. With MongoDB Database Tools installed:
```bash
mongodump --uri="<production MONGODB_URI>" --out=backup-$(date +%F)
```
Photos are in Cloudinary; your original files are the `sweater_photo` folder.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Admin login says "Origin not allowed" / any POST returns 403 `ORIGIN_NOT_ALLOWED` | `CLIENT_ORIGINS` is missing the exact site URL you are visiting (including a custom domain). Add it, redeploy |
| Page refresh on `/shop` gives 404 | `vercel.json` not applied. Root Directory must be the repo root |
| Photos do not load | `STORAGE_PROVIDER=cloudinary` and a valid `CLOUDINARY_URL`; re-run step 6 |
| Admin photo upload fails with 413 | Photo too large and shrinking failed. Resize it to about 2400 px first |
| Admin photo upload times out | Upload fewer/smaller photos, or import from your computer (step 6) |
| Random `503 DB_UNAVAILABLE` | Atlas free cluster paused (click Resume in Atlas) or too many connections; wait a minute |
| First request slow | Cold start (1 to 3 s). Normal |
| "Too many requests" for normal use | The rate limiter is per instance; if a shared office IP trips it, raise limits in `server/src/core/middleware/rateLimit.ts` |

## What I could and could not verify
The Vercel entry file loads, answers routes, returns a clean JSON error when the database is unreachable, rejects unknown origins with 403 and accepts the Vercel production/preview hosts (checked locally with the compiled server). I have **not** run a real deployment on Vercel, so the first deploy is the real test: if anything in steps 4 to 5 behaves differently, the deployment log will say why.
