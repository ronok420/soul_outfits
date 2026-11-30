import { Router } from 'express';
import { siteUrl } from '../../config/env.js';
import { Category } from '../categories/category.model.js';
import { Product } from './product.model.js';

const x = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);
export const sitemapRouter = Router().get('/sitemap.xml', async (req, res) => {
  const base = siteUrl || `${req.protocol}://${req.get('x-forwarded-host') ?? req.get('host')}`;
  const [cats, prods] = await Promise.all([Category.find({ isActive: true }).lean(), Product.find({ isActive: true, deletedAt: null }).select('slug updatedAt').lean()]);
  const urls = [
    { loc: '/', pri: '1.0' }, { loc: '/shop', pri: '0.9' }, { loc: '/track', pri: '0.3' },
    ...cats.map((c) => ({ loc: `/shop?category=${c.slug}`, pri: '0.8' })),
    ...prods.map((p) => ({ loc: `/product/${p.slug}`, pri: '0.9', mod: p.updatedAt?.toISOString().slice(0, 10) })),
  ];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u: any) => `  <url><loc>${x(base + u.loc)}</loc>${u.mod ? `<lastmod>${u.mod}</lastmod>` : ''}<priority>${u.pri}</priority></url>`).join('\n')}\n</urlset>`);
});
