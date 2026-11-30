# 6. Deploy (overview)

**Free, step-by-step guide for both backend and frontend: [07-free-deployment.md](07-free-deployment.md).** Read that one. This page is only a summary.

The full step-by-step is in the root `README.md` (Atlas, Cloudinary, Render, Vercel, CORS, sitemap). Short version:

1. Atlas cluster and database user; allow your API host in Network Access.
2. Cloudinary account, copy the cloud name, API key and API secret into `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
3. API on Render (`render.yaml`) or a VPS (`server/Dockerfile`): set `MONGODB_URI`, `JWT_*`, `CLIENT_ORIGINS`, `SITE_URL`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`, `STORAGE_PROVIDER=cloudinary` and the three `CLOUDINARY_*` values.
4. Seed production from your machine with the production `.env`: `import-assets --optimize`, then `seed-admin`.
5. Storefront on Vercel/Netlify (root `client`): set `VITE_API_URL`, `VITE_ASSET_URL`, `VITE_SITE_URL`.
6. Put the storefront URL back into the API's `CLIENT_ORIGINS` and `SITE_URL`. Edit `Sitemap:` in `client/public/robots.txt`.

Before launch: rotate the Atlas password, change the admin password, remove the `0.0.0.0/0` Atlas rule if you used it, fill in fabric text and real stock in the admin panel.
