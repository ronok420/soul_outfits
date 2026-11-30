import cors from 'cors';
import type { RequestHandler } from 'express';
import { clientOrigins } from './env.js';

/**
 * CLIENT_ORIGINS=*  : any site may call the API, but WITHOUT credentials (cookies are never exposed cross-origin).
 *                     This is what you want when the storefront proxies /api (Netlify/Vercel): nothing to configure.
 * CLIENT_ORIGINS=a,b: only these sites, with credentials (required when the site and API are on different domains).
 */
export const wildcardOrigins = clientOrigins.includes('*');
const allow = cors(wildcardOrigins ? { origin: true, credentials: false } : { origin: clientOrigins, credentials: true });

/** In list mode, requests carrying an Origin from an unlisted site are refused outright (403). */
export const corsMiddleware: RequestHandler = (req, res, next) => {
  const origin = req.headers.origin;
  if (!wildcardOrigins && origin && !clientOrigins.includes(origin)) {
    res.status(403).json({ success: false, error: { code: 'ORIGIN_NOT_ALLOWED', message: 'This origin is not allowed' } });
    return;
  }
  allow(req, res, next);
};
