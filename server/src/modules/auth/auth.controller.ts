import type { RequestHandler, Response } from 'express';
import { env } from '../../config/env.js';
import { ok } from '../../core/utils/respond.js';
import { AppError } from '../../core/errors/AppError.js';
import * as svc from './auth.service.js';

const base = { httpOnly: true, secure: env.COOKIE_SECURE || env.COOKIE_SAMESITE === 'none', sameSite: env.COOKIE_SAMESITE } as const;
function setCookies(res: Response, access: string, refresh: string) {
  res.cookie('so_access', access, { ...base, maxAge: svc.ACCESS_TTL * 1000, path: '/' });
  res.cookie('so_refresh', refresh, { ...base, maxAge: svc.REFRESH_TTL * 1000, path: '/api/v1/auth' });
}
export const login: RequestHandler = async (req, res) => {
  const r = await svc.login(req.body.email, req.body.password);
  setCookies(res, r.access, r.refresh);
  ok(res, r.admin);
};
export const refresh: RequestHandler = async (req, res) => {
  const t = req.cookies?.so_refresh;
  if (!t) throw AppError.unauthorized();
  const r = await svc.refresh(t);
  setCookies(res, r.access, r.refresh);
  ok(res, r.admin);
};
export const logout: RequestHandler = async (_req, res) => {
  res.clearCookie('so_access', { ...base, path: '/' });
  res.clearCookie('so_refresh', { ...base, path: '/api/v1/auth' });
  ok(res, { loggedOut: true });
};
export const me: RequestHandler = async (req, res) => ok(res, await svc.me(req.admin!.id));
export const listAdmins: RequestHandler = async (_req, res) => ok(res, await svc.listAdmins());
export const createAdmin: RequestHandler = async (req, res) => ok(res, await svc.createAdmin(req.body), undefined, 201);
export const removeAdmin: RequestHandler = async (req, res) => { await svc.removeAdmin(String(req.params.id), req.admin!.id); ok(res, { removed: true }); };
export const changePassword: RequestHandler = async (req, res) => { await svc.changePassword(req.admin!.id, req.body.current, req.body.next); ok(res, { changed: true }); };
