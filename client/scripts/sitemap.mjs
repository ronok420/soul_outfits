// Generates public/sitemap.xml at build time from the live API. Usage:
//   SITE_URL=https://www.example.com API_URL=https://api.example.com/api/v1 npm run sitemap
// Falls back to the static pages if the API is unreachable, so builds never fail because of it.
import { writeFileSync } from 'node:fs';

const site = (process.env.SITE_URL ?? '').replace(/\/$/, '');
const api = process.env.API_URL ?? process.env.VITE_API_URL;
if (!site) { console.log('sitemap: SITE_URL not set, skipping'); process.exit(0); }
const urls = ['/', '/shop', '/track'];
try {
  const get = async (p) => (await (await fetch(api + p, { signal: AbortSignal.timeout(8000) })).json()).data;
  (await get('/categories')).forEach((c) => urls.push(`/shop?category=${c.slug}`));
  (await get('/products?limit=60')).forEach((p) => urls.push(`/product/${p.slug}`));
} catch (e) { console.warn('sitemap: API unreachable, writing static pages only (' + e.message + ')'); }
const x = (s) => s.replace(/&/g, '&amp;');
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${x(site + u)}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`sitemap: wrote ${urls.length} urls`);
