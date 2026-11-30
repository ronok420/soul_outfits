# 7. Deploy for free: full guide (backend + frontend)

Goal: put the store online with **no monthly cost**. Two routes are covered. Pick one.

| | Route A: Free cloud services (easiest) | Route B: One free Oracle Cloud server (best quality) |
|---|---|---|
| Frontend | Netlify | Same server (Caddy serves the files) |
| Backend | Render free web service | Same server (Node + pm2) |
| Database | MongoDB Atlas free (M0) | MongoDB Atlas free (M0) |
| Photos | Cloudinary free | Server disk |
| Domain | `yourstore.netlify.app` | Free `sslip.io` address, or your own domain |
| Backend sleeps? | **Yes** (after 15 min idle; first visit takes 30 to 60 s) unless you keep it awake (see 4.5) | No |
| Setup time | about 45 min | about 90 min |
| Card needed | Usually no | Yes, for identity check (not charged on Always Free) |

> Free-tier limits and rules change. The numbers below were right when this guide was written; check each provider's pricing page before you rely on them.

**Prefer one place with no sleeping?** See [08-vercel-deployment.md](08-vercel-deployment.md) (frontend + API both on Vercel). It needs Vercel's paid plan for a commercial shop.

**Commercial use:** Netlify's free plan, Render's free plan, Atlas M0, Cloudinary free and Oracle Always Free may be used for a real shop. **Vercel's free "Hobby" plan is for non-commercial use only, so do not use it for this store.**

---

## 0. What you need
- A GitHub account (to hold the code).
- Your project folder `soul_outfits` with everything working locally.
- The Atlas connection must already work from your computer (see `01-getting-started.md`).
- About 30 minutes of attention. Keep a notes file: you will copy several URLs and secrets between websites. **Never paste secrets into chat, tickets or the repository.**

## 1. Put the code on GitHub

```bash
cd ~/Documents/ronoks-lab/xephyr-labs/soul_outfits
git init
git add -A
git status            # CHECK: no .env files, no node_modules, no server/uploads in the list
git commit -m "Soul Outfits"
git branch -M main
```
Create an empty **private** repository on github.com (no README), then:
```bash
git remote add origin https://github.com/<you>/soul-outfits.git
git push -u origin main
```
`.gitignore` already excludes `.env`, `node_modules`, `dist` and `server/uploads`. If `git status` ever shows a `.env` file, stop and do not commit it. The `sweater_photo/` folder (your original photos) is committed unless you add it to `.gitignore`; you do not need it online after the first import.

## 2. MongoDB Atlas (database, free)

1. Sign in at mongodb.com/atlas. Create a project. **Create a cluster, choose the free M0 tier**, a provider and a region close to Bangladesh (Mumbai or Singapore).
2. **Database Access, Add New Database User.** Username `soul_prod`, a long generated password. Under *Built-in role* choose **Read and write to any database** (or, better, *Specific privileges* limited to database `soul_outfits`). Use a **different user and password from the one in your local `.env`**.
3. **Network Access, Add IP Address.**
   - Route A (Render): Render's free instances do not have one fixed IP, so click **Allow access from anywhere** (`0.0.0.0/0`). This is acceptable because the database still needs the long password and TLS. Do not reuse that password anywhere else.
   - Route B (Oracle): add the server's public IP instead of `0.0.0.0/0`.
4. **Connect, Drivers, Node.js.** Copy the connection string and put the database name in it:
   ```
   mongodb+srv://soul_prod:<PASSWORD>@cluster0.xxxxx.mongodb.net/soul_outfits?retryWrites=true&w=majority
   ```
   If the password contains `@ : / ? # %`, URL-encode them (`@` becomes `%40`).
5. **Backups:** M0 has no automatic backups. Take a copy now and then (section 9).

## 3. Photo storage

### Route A: Cloudinary (free)
Render's disk is wiped on every restart, so uploaded photos must live elsewhere.
1. Create a free account at cloudinary.com.
2. Dashboard: your **Cloud name** is shown at the top. Then **Settings (gear icon), API Keys**: copy the **API Key** and the **API Secret** (click the eye icon). They become `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. The secret is like a password: never commit it or paste it in chat.
3. Free allowance is about 25 monthly "credits" of storage plus bandwidth. A full set of optimised store photos is roughly 30 MB, which is small. If you ever run out, photos stop loading, so watch the usage page.

### Route B: server disk
Nothing to set up: the API writes to `server/uploads` and serves `/uploads`. Back this folder up (section 9).

## 4. Route A: deploy the backend on Render

### 4.1 Create the service
Option 1 (recommended): Render dashboard, **New, Blueprint**, connect your GitHub repo. Render reads `render.yaml` and creates the service `soul-outfits-api`.
Option 2 (manual): **New, Web Service**, pick the repo and set:

| Field | Value |
|---|---|
| Root Directory | `server` |
| Runtime | Node |
| Build Command | `npm ci --include=dev && npm run build` |
| Start Command | `npm start` |
| Instance type | Free |
| Health Check Path | `/api/v1/health` |

### 4.2 Environment variables (Render, Environment tab)
| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `22` |
| `MONGODB_URI` | the Atlas string from step 2.4 |
| `JWT_ACCESS_SECRET` | 64 random hex characters (`openssl rand -hex 32`) |
| `JWT_REFRESH_SECRET` | another, different 64 hex characters |
| `CLIENT_ORIGINS` | `*` (recommended with the Netlify `/api` proxy: nothing to keep in sync, and cookies are never exposed to other sites). Stricter alternative: `https://YOUR-SITE.netlify.app` (exact, no trailing slash) |
| `SITE_URL` | `https://YOUR-SITE.netlify.app` (used for the sitemap) |
| `COOKIE_SECURE` | `true` |
| `COOKIE_SAMESITE` | `lax` (the storefront proxies `/api`, see 5.3) |
| `STORAGE_PROVIDER` | `cloudinary` |
| `CLOUDINARY_CLOUD_NAME` | your cloud name (Cloudinary dashboard, top of the page) |
| `CLOUDINARY_API_KEY` | Cloudinary, Settings, API Keys |
| `CLOUDINARY_API_SECRET` | same page (click the eye icon; keep it secret) |
| `PUBLIC_BASE_URL` | this service's URL, e.g. `https://soul-outfits-api.onrender.com` |

Save and let it deploy. When it is *Live*, open `https://<your-service>.onrender.com/api/v1/health`. You should see `{"success":true,"data":{"status":"ok","db":true,...}}`. If `db` is `false` or the deploy fails, read the **Logs** tab (usually the Atlas password, the `0.0.0.0/0` rule, or a missing variable).

### 4.3 Load your photos, products and the admin account
This runs **on your own computer** (much faster than the free server, which matters because photos are converted to WebP/AVIF).

1. In `server/.env` put the **production** `MONGODB_URI` (if you use a separate production database) and your real `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. You do not need to edit `STORAGE_PROVIDER` for this step.
2. Run the one command:
   ```bash
   cd server
   npm run seed:cloudinary
   ```
   It tests the Cloudinary login, shows which database it will write to, and asks you to type `yes`. Then it converts and uploads about 15 photos (several minutes) and seeds the 3 categories and 3 products.
3. Only if this is a **new database**, create the admin (prints the password once, save it):
   ```bash
   npx tsx src/scripts/seed-admin.ts you@example.com "Your Name"
   ```
4. If you used a temporary production `MONGODB_URI`, put your normal development value back in `server/.env`.

> Run it **once**. A second run resets those products' photos, stock, prices and featured flags to the starting values.

### 4.4 Test it from the API directly
```bash
curl https://<your-service>.onrender.com/api/v1/products | head -c 300
```
Product image URLs must start with `https://res.cloudinary.com/...`.

### 4.5 The "sleeping" free server
A free Render service stops after 15 minutes without traffic. The next visitor waits 30 to 60 seconds. Options:
- **Keep it awake (free):** create a free monitor at uptimerobot.com that requests `https://<your-service>.onrender.com/api/v1/health` every 5 minutes. One free service fits inside the monthly free hours.
- Upgrade the service to a paid instance later.
- Use Route B, which never sleeps.

### 4.6 Free-server limits to know about
- Tiny CPU and about 512 MB of memory. Uploading one or two photos in the admin panel works but can take 30 to 90 seconds. **Do big photo batches with the import script on your computer, not in the admin page.** Resize phone photos to about 3000 px on the long side before uploading in admin.
- Netlify's proxy (step 5.3) gives up on requests that take longer than roughly 30 seconds. If an admin photo upload shows an error, try a smaller photo, or upload it from your computer with the import script.

## 5. Route A: deploy the frontend on Netlify

### 5.1 Create the site
1. netlify.com, **Add new site, Import an existing project**, choose GitHub and your repo.
2. Settings (they are also in `netlify.toml`, so they should fill in automatically):
   - Base directory: leave empty (repository root)
   - Build command: `npm ci && npm run build --workspace client`
   - Publish directory: `client/dist`
3. **Site configuration, Environment variables:**

| Key | Value |
|---|---|
| `NODE_VERSION` | `22` |
| `VITE_API_URL` | `/api/v1` |
| `VITE_ASSET_URL` | *(leave empty)* |
| `VITE_SITE_URL` | `https://YOUR-SITE.netlify.app` (you can rename the site under *Site configuration, Change site name* first) |

   Leaving `VITE_ASSET_URL` empty is correct: Cloudinary photos use their own full URLs.

### 5.2 Tell Netlify where your API lives
Open `client/public/_redirects` and replace both `YOUR-API.onrender.com` with your Render host name, then commit and push:
```
/api/*       https://soul-outfits-api.onrender.com/api/:splat      200
/uploads/*   https://soul-outfits-api.onrender.com/uploads/:splat  200
/sitemap.xml https://soul-outfits-api.onrender.com/sitemap.xml     200
/*           /index.html                                           200
```
Netlify rebuilds on every push to `main`.

### 5.3 Why the proxy matters
Browsers block "third-party cookies". If the storefront (`netlify.app`) called the API on a different domain (`onrender.com`) directly, the admin login cookie would be blocked in Safari, Brave and strict Chrome/Firefox, and **admin login would fail for you or your staff**. With the rules above the browser only talks to `yourstore.netlify.app`; Netlify forwards `/api/...` to Render. Same domain, so cookies just work, and `COOKIE_SAMESITE=lax` is enough.

(If you ever skip the proxy: set `VITE_API_URL` to the full API URL, `VITE_ASSET_URL` to the API origin, `COOKIE_SAMESITE=none`, `COOKIE_SECURE=true` and **list the site URL in `CLIENT_ORIGINS`** (`*` is not allowed in that mode). Expect login problems in browsers that block third-party cookies.)

### 5.4 Finish wiring
1. Back on Render, set `SITE_URL` to `https://YOUR-SITE.netlify.app` (and `CLIENT_ORIGINS` too if you chose the strict list instead of `*`). Save (the service restarts).
2. Edit `client/public/robots.txt`: change `YOUR-DOMAIN` in the `Sitemap:` line to your Netlify host name. Commit and push.
3. Open your site. The home page should show products. Open `/admin` and sign in.

## 6. Route B: everything on one free Oracle Cloud server

Use this if the sleeping server is not acceptable, or you want photos on your own disk. It is more technical; follow each step literally.

### 6.1 Create the server
1. Sign up at oracle.com/cloud/free (needs a card for verification; Always Free resources are not charged).
2. **Compute, Instances, Create instance.** Image: **Ubuntu 22.04**. Shape: choose an **Always Free eligible** one (for example *VM.Standard.A1.Flex* with 2 OCPU and 12 GB, or *VM.Standard.E2.1.Micro*). If capacity is "out of host capacity", try again later or another availability domain.
3. Add your SSH public key (or let Oracle generate one and download it). Create. Note the **public IP**.
4. **Networking, your VCN, Security Lists, Ingress rules**: add rules for TCP ports **80** and **443** from `0.0.0.0/0`.
5. Connect: `ssh -i <your-key> ubuntu@<PUBLIC_IP>`.
6. Open the ports on the server's own firewall:
   ```bash
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
   sudo apt-get update && sudo apt-get install -y netfilter-persistent && sudo netfilter-persistent save
   ```

### 6.2 Install the tools
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs git debian-keyring debian-archive-keyring apt-transport-https curl
sudo npm i -g pm2
# Caddy (automatic HTTPS)
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt-get update && sudo apt-get install -y caddy
```

### 6.3 Get the code and build
```bash
git clone https://github.com/<you>/soul-outfits.git && cd soul-outfits
npm ci
```
Create `server/.env` (this is the only copy of the production secrets, keep it private):
```
NODE_ENV=production
PORT=4000
MONGODB_URI=<Atlas string, step 2.4>
JWT_ACCESS_SECRET=<openssl rand -hex 32>
JWT_REFRESH_SECRET=<openssl rand -hex 32>
CLIENT_ORIGINS=*
SITE_URL=https://<PUBLIC_IP>.sslip.io
COOKIE_SECURE=true
COOKIE_SAMESITE=lax
STORAGE_PROVIDER=local
UPLOAD_DIR=/home/ubuntu/soul-uploads
PUBLIC_BASE_URL=https://<PUBLIC_IP>.sslip.io
```
Create `client/.env`:
```
VITE_API_URL=/api/v1
VITE_ASSET_URL=
VITE_SITE_URL=https://<PUBLIC_IP>.sslip.io
```
Build and start:
```bash
mkdir -p /home/ubuntu/soul-uploads
npm run build --workspace server
npm run build --workspace client
cd server && pm2 start dist/server.js --name soul-api && pm2 save && pm2 startup   # run the command pm2 prints
```
(`<PUBLIC_IP>.sslip.io` is a free name that points to your IP, for example `129.80.1.2.sslip.io`. Replace it with your own domain whenever you buy one.)

### 6.4 Web server and HTTPS (Caddy)
`sudo nano /etc/caddy/Caddyfile`:
```
129.80.1.2.sslip.io {
    encode zstd gzip
    handle /api/* {
        reverse_proxy localhost:4000
    }
    handle /uploads/* {
        reverse_proxy localhost:4000
    }
    handle /sitemap.xml {
        reverse_proxy localhost:4000
    }
    handle {
        root * /home/ubuntu/soul-outfits/client/dist
        try_files {path} /index.html
        file_server
    }
}
```
(Use your own IP.) Then `sudo systemctl reload caddy`. Caddy gets the HTTPS certificate by itself. Browse to `https://<PUBLIC_IP>.sslip.io`.

### 6.5 Load the data
On the server:
```bash
cd ~/soul-outfits/server
# put your photos on the server first, e.g. from your computer: scp -r -i <key> sweater_photo ubuntu@<IP>:~/soul-outfits/
npx tsx src/scripts/import-assets.ts ../sweater_photo --optimize
npx tsx src/scripts/seed-admin.ts you@example.com "Your Name"
```
Photos are written into `/home/ubuntu/soul-uploads`.

### 6.6 Updating later
```bash
cd ~/soul-outfits && git pull && npm ci
npm run build --workspace server && npm run build --workspace client
pm2 restart soul-api
```

## 7. Your own domain (optional, not free)
Buy a domain (a `.com` is about 1,000 to 1,500 BDT a year). Netlify: *Domain management, Add a domain*, follow the DNS steps. Then update `CLIENT_ORIGINS`, `SITE_URL`, `VITE_SITE_URL` and the `Sitemap:` line to the new domain and redeploy.

## 8. Go-live checklist
- [ ] `/api/v1/health` shows `"db": true`.
- [ ] Home page, shop and a product page load with photos; zoom works.
- [ ] Place a test order on a phone. It appears in `/admin/orders` with the right total (price + delivery).
- [ ] Mark the test order **cancelled** (stock returns), then delete nothing else.
- [ ] Admin password changed to your own (Account & team).
- [ ] Atlas production password is different from your local one; the local-development Atlas password you pasted in chat earlier is **rotated**.
- [ ] In admin: real stock numbers, fabric text, WhatsApp number, delivery charges, announcement text.
- [ ] `robots.txt` `Sitemap:` line updated; `https://<site>/sitemap.xml` opens.
- [ ] If you used `0.0.0.0/0` in Atlas, the database password is long and unique.
- [ ] A keep-awake monitor is set (Route A) or `pm2 status` shows `online` (Route B).

## 9. Backups (do this monthly, and before big changes)
Install MongoDB Database Tools (mongodb.com/try/download/database-tools), then:
```bash
mongodump --uri="<production MONGODB_URI>" --out=backup-$(date +%F)
```
Keep the folder somewhere safe (not in the repository). Restore with `mongorestore --uri="..." backup-YYYY-MM-DD`.
Route B also: copy `/home/ubuntu/soul-uploads` (`scp -r` to your computer). Route A: photos live in Cloudinary; the originals are your `sweater_photo` folder.

## 10. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| First page load takes 30 to 60 s, then is fast | Render free instance was asleep. Add the UptimeRobot keep-awake (4.5) |
| Site loads but no products / "Something slipped" | API down or `_redirects` still says `YOUR-API`. Check the API `/api/v1/health` directly and 5.2 |
| `db: false` in health, or deploy crash "Could not connect to any servers" | Atlas Network Access missing `0.0.0.0/0` (or your server IP), wrong password, or cluster paused |
| Admin login works then logs out / loops | Cookie issue: you skipped the proxy. Use the `/api` proxy (5.3), `COOKIE_SECURE=true`, `COOKIE_SAMESITE=lax` |
| `CORS` error or 403 `ORIGIN_NOT_ALLOWED` | Set `CLIENT_ORIGINS=*` (works with the proxy setup), or make the list exactly equal the site URL (https, no trailing slash). `*` is refused together with `COOKIE_SAMESITE=none` because that would let other sites use your admin cookie |
| Photos missing | Route A: `STORAGE_PROVIDER=cloudinary` and valid `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`; re-run the import against production. Route B: check `UPLOAD_DIR` and the Caddy `/uploads/*` rule |
| Admin photo upload fails or times out | Free server is slow or hit the proxy time limit. Use a smaller photo, or import from your computer |
| Deploy log says out of memory | Free instance has ~512 MB. Avoid uploading several large photos at once |
| `npm ci` fails on Render | Build command must be `npm ci --include=dev && npm run build` (TypeScript is a dev dependency) |
| 404 when refreshing `/shop` | SPA fallback missing: the last `_redirects` line `/* /index.html 200` must stay, and be last |
| Orders rejected "out of stock" unexpectedly | Stock is 20 per size by default and decreases per order; set real numbers in admin |

## 11. Costs and limits at a glance (approximate, verify before relying)
- Netlify free: generous bandwidth for a small store, 300 build minutes a month.
- Render free: 750 instance hours a month (enough for one always-on service), sleeps when idle, small CPU/RAM.
- Atlas M0: 512 MB storage, shared, no automatic backups. Thousands of orders fit comfortably.
- Cloudinary free: small monthly credit pool; fine for a few dozen product photos.
- Oracle Always Free: no time limit, but it needs a card to sign up and capacity varies by region.
When the store grows, the first upgrades to consider are a paid Render instance (no sleeping, faster uploads) and Atlas M2/M5 (backups).
