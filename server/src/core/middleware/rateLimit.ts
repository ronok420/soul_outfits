import rateLimit from 'express-rate-limit';

const msg = { success: false, error: { code: 'RATE_LIMIT', message: 'Too many requests, slow down.' } };
export const apiLimiter = rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false, message: msg });
export const orderLimiter = rateLimit({ windowMs: 10 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false, message: msg });
export const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 8, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false, message: msg });
