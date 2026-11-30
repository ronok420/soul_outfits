import type { RequestHandler } from 'express';

// Express 5 safe NoSQL-injection guard: strips keys starting with `$` or containing `.`.
function clean(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      out[k] = clean(val);
    }
    return out;
  }
  return v;
}

export const sanitize: RequestHandler = (req, _res, next) => {
  req.body = clean(req.body);
  Object.defineProperty(req, 'query', { value: clean(req.query), writable: true });
  next();
};
