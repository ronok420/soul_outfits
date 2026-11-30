import cors from 'cors';
import type { RequestHandler } from 'express';
import { clientOrigins } from './env.js';

const allow = cors({ origin: clientOrigins, credentials: true });

/** Requests that carry an Origin header from a site we do not list are refused outright (403), not just left without CORS headers. */
export const corsMiddleware: RequestHandler = (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && !clientOrigins.includes(origin)) {
    res.status(403).json({ success: false, error: { code: 'ORIGIN_NOT_ALLOWED', message: 'This origin is not allowed' } });
    return;
  }
  allow(req, res, next);
};
