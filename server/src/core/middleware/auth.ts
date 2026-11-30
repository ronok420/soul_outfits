import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError.js';
import { verifyAccess } from '../../modules/auth/auth.service.js';

declare module 'express-serve-static-core' {
  interface Request { admin?: { id: string; role: 'owner' | 'staff' } }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const t = req.cookies?.so_access;
  if (!t) return next(AppError.unauthorized());
  try {
    const p = verifyAccess(t);
    req.admin = { id: p.sub, role: p.role };
    next();
  } catch { next(AppError.unauthorized('Token expired')); }
};
export const requireRole = (role: 'owner'): RequestHandler => (req, _res, next) =>
  req.admin?.role === role ? next() : next(AppError.forbidden('Owner only'));
