import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../core/errors/AppError.js';
import { Admin } from './admin.model.js';

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60_000;
export const ACCESS_TTL = 15 * 60;
export const REFRESH_TTL = 7 * 24 * 3600;

export interface TokenPayload { sub: string; role: 'owner' | 'staff'; v: number }
export const signAccess = (a: { id: string; role: any; tokenVersion: number }) =>
  jwt.sign({ sub: a.id, role: a.role, v: a.tokenVersion }, env.JWT_ACCESS_SECRET, { expiresIn: ACCESS_TTL });
export const signRefresh = (a: { id: string; role: any; tokenVersion: number }) =>
  jwt.sign({ sub: a.id, role: a.role, v: a.tokenVersion }, env.JWT_REFRESH_SECRET, { expiresIn: REFRESH_TTL });
export const verifyAccess = (t: string) => jwt.verify(t, env.JWT_ACCESS_SECRET) as TokenPayload;
export const verifyRefresh = (t: string) => jwt.verify(t, env.JWT_REFRESH_SECRET) as TokenPayload;

const publicAdmin = (a: any) => ({ id: String(a._id), name: a.name, email: a.email, role: a.role, lastLogin: a.lastLogin });

export async function login(email: string, password: string) {
  const admin = await Admin.findOne({ email });
  // constant-ish work to blunt user enumeration
  const hash = admin?.passwordHash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin';
  if (admin?.lockUntil && admin.lockUntil > new Date()) throw new AppError(423, 'Account locked. Try again in a few minutes.', 'LOCKED');
  const good = await bcrypt.compare(password, hash);
  if (!admin || !good) {
    if (admin) {
      admin.failedAttempts += 1;
      if (admin.failedAttempts >= MAX_FAILS) { admin.lockUntil = new Date(Date.now() + LOCK_MS); admin.failedAttempts = 0; }
      await admin.save();
    }
    throw AppError.unauthorized('Invalid email or password');
  }
  admin.failedAttempts = 0; admin.lockUntil = undefined; admin.lastLogin = new Date();
  await admin.save();
  return { admin: publicAdmin(admin), access: signAccess({ id: String(admin._id), role: admin.role, tokenVersion: admin.tokenVersion }), refresh: signRefresh({ id: String(admin._id), role: admin.role, tokenVersion: admin.tokenVersion }) };
}

export async function refresh(token: string) {
  let p: TokenPayload;
  try { p = verifyRefresh(token); } catch { throw AppError.unauthorized('Session expired'); }
  const admin = await Admin.findById(p.sub);
  if (!admin || admin.tokenVersion !== p.v) throw AppError.unauthorized('Session expired');
  const a = { id: String(admin._id), role: admin.role, tokenVersion: admin.tokenVersion };
  return { admin: publicAdmin(admin), access: signAccess(a), refresh: signRefresh(a) };
}
export async function logoutAll(id: string) { await Admin.updateOne({ _id: id }, { $inc: { tokenVersion: 1 } }); }
export const me = async (id: string) => { const a = await Admin.findById(id); if (!a) throw AppError.unauthorized(); return publicAdmin(a); };

export async function createAdmin(input: { name: string; email: string; password: string; role: 'owner' | 'staff' }) {
  if (await Admin.exists({ email: input.email })) throw AppError.conflict('Email already in use');
  const a = await Admin.create({ name: input.name, email: input.email, role: input.role, passwordHash: await bcrypt.hash(input.password, 12) });
  return publicAdmin(a);
}
export const listAdmins = async () => (await Admin.find().sort({ createdAt: 1 })).map(publicAdmin);
export async function removeAdmin(id: string, selfId: string) {
  if (id === selfId) throw AppError.badRequest('You cannot remove yourself');
  const a = await Admin.findByIdAndDelete(id);
  if (!a) throw AppError.notFound('Admin not found');
}
export async function changePassword(id: string, current: string, next: string) {
  const a = await Admin.findById(id);
  if (!a || !(await bcrypt.compare(current, a.passwordHash))) throw AppError.badRequest('Current password is wrong');
  a.passwordHash = await bcrypt.hash(next, 12); a.tokenVersion += 1; await a.save();
}
