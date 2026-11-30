import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from './AppError.js';
import { logger } from '../utils/logger.js';

export const notFoundHandler: RequestHandler = (_req, _res, next) => next(AppError.notFound('Route not found'));

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ success: false, error: { code: 'VALIDATION', message: 'Invalid input', details: err.flatten() } });
    return;
  }
  if (err instanceof AppError) {
    res.status(err.status).json({ success: false, error: { code: err.code, message: err.message, details: err.details } });
    return;
  }
  logger.error({ err, reqId: (req as any).id }, 'unhandled error');
  res.status(500).json({ success: false, error: { code: 'INTERNAL', message: 'Something went wrong' } });
};
