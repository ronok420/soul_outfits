import { API_BASE as BASE, ASSET_BASE } from './config';

/** Cookies are only needed for the admin area. Public store calls are sent without credentials, so they work cross-origin with CLIENT_ORIGINS=*. */
const needsCookies = (path: string) => path.startsWith('/admin') || path.startsWith('/auth');

export class ApiError extends Error {
  status: number; code?: string; details?: unknown;
  constructor(status: number, message: string, code?: string, details?: unknown) {
    super(message);
    this.status = status; this.code = code; this.details = details;
  }
}
export interface ApiResult<T> { data: T; meta?: Record<string, any> }

async function raw<T>(path: string, init: RequestInit = {}, retry = true): Promise<ApiResult<T>> {
  const res = await fetch(BASE + path, {
    ...init,
    credentials: needsCookies(path) ? 'include' : 'omit',
    headers: { ...(init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...init.headers },
  });
  if (res.status === 401 && retry && path.startsWith('/admin')) {
    const r = await fetch(BASE + '/auth/refresh', { method: 'POST', credentials: 'include' });
    if (r.ok) return raw<T>(path, init, false);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new ApiError(res.status, json?.error?.message ?? 'Something went wrong', json?.error?.code, json?.error?.details);
  return { data: json.data as T, meta: json.meta };
}
const body = (b: unknown) => (b instanceof FormData ? b : JSON.stringify(b));
export const api = {
  get: <T>(p: string) => raw<T>(p),
  post: <T>(p: string, b?: unknown) => raw<T>(p, { method: 'POST', body: b === undefined ? undefined : body(b) }),
  put: <T>(p: string, b?: unknown) => raw<T>(p, { method: 'PUT', body: body(b) }),
  patch: <T>(p: string, b?: unknown) => raw<T>(p, { method: 'PATCH', body: body(b) }),
  del: <T>(p: string) => raw<T>(p, { method: 'DELETE' }),
};
/** Product image URLs from the API are server-relative (/uploads/...). */
export const assetUrl = (u?: string) => (!u ? '' : /^https?:/.test(u) ? u : ASSET_BASE + u);
