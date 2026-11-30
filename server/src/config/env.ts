import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  MONGODB_URI: z.string().min(1),
  CLIENT_ORIGINS: z.string().default('http://localhost:5173'),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  COOKIE_SECURE: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  STORAGE_PROVIDER: z.enum(['local', 'cloudinary']).default('local'),
  CLOUDINARY_URL: z.string().optional(), // all-in-one alternative: cloudinary://KEY:SECRET@CLOUD_NAME
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  SITE_URL: z.string().optional(),
  UPLOAD_DIR: z.string().default('uploads'),
  // PUBLIC_BASE_URL: z.string().default('http://localhost:4000'), // local backend
  PUBLIC_BASE_URL: z.string().default('https://soul-outfits.onrender.com'),
});

const parsed = schema.refine((e) => !(e.CLIENT_ORIGINS.split(',').map((x) => x.trim()).includes('*') && e.COOKIE_SAMESITE === 'none'), { message: 'CLIENT_ORIGINS=* cannot be combined with COOKIE_SAMESITE=none. List your site URL(s) explicitly, or proxy /api and use lax.' }).refine((e) => !process.env.VERCEL || e.STORAGE_PROVIDER === 'cloudinary', { message: 'On Vercel set STORAGE_PROVIDER=cloudinary (the function disk is read-only and temporary)' }).refine((e) => e.STORAGE_PROVIDER !== 'cloudinary' || !!e.CLOUDINARY_URL || (!!e.CLOUDINARY_CLOUD_NAME && !!e.CLOUDINARY_API_KEY && !!e.CLOUDINARY_API_SECRET), { message: 'STORAGE_PROVIDER=cloudinary needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET (or CLOUDINARY_URL)' }).safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment:', JSON.stringify(parsed.error.flatten(), null, 1));
  process.exit(1);
}
export const env = parsed.data;
const vercelHosts = [process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean).map((h) => `https://${h}`);
const prodHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl = (env.SITE_URL ?? (prodHost ? `https://${prodHost}` : env.CLIENT_ORIGINS.split(',')[0]!.replace(/^\*$/, ''))).trim().replace(/\/$/, '');
// SITE_URL (the public storefront) is always allowed too, so setting it once is enough; same-origin POSTs send an Origin header.
export const clientOrigins = [...new Set([...env.CLIENT_ORIGINS.split(',').map((s) => s.trim()), ...vercelHosts, ...(siteUrl ? [siteUrl] : [])])];
