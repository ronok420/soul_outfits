import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

export const validate =
  (schemas: { body?: ZodType; query?: ZodType; params?: ZodType }): RequestHandler =>
  (req, _res, next) => {
    try {
      if (schemas.body) req.body = schemas.body.parse(req.body);
      if (schemas.query) Object.defineProperty(req, 'query', { value: schemas.query.parse(req.query), writable: true });
      if (schemas.params) Object.defineProperty(req, 'params', { value: schemas.params.parse(req.params), writable: true });
      next();
    } catch (e) { next(e); }
  };
