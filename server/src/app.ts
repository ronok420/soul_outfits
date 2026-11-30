import express from 'express';
import helmet from 'helmet';
import hpp from 'hpp';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { pinoHttp } from 'pino-http';
import mongoose from 'mongoose';
import { corsMiddleware } from './config/cors.js';
import { env } from './config/env.js';
import { logger } from './core/utils/logger.js';
import { sanitize } from './core/middleware/sanitize.js';
import { apiLimiter } from './core/middleware/rateLimit.js';
import { authRouter, adminsRouter } from './modules/auth/auth.routes.js';
import { publicCategoryRouter, adminCategoryRouter } from './modules/categories/category.routes.js';
import { publicProductRouter, adminProductRouter } from './modules/products/product.routes.js';
import { publicOrderRouter, adminOrderRouter } from './modules/orders/order.routes.js';
import { publicSettingsRouter, adminSettingsRouter } from './modules/settings/settings.routes.js';
import { adminCustomerRouter } from './modules/customers/customer.routes.js';
import { adminAnalyticsRouter } from './modules/analytics/analytics.routes.js';
import { adminUploadRouter } from './modules/uploads/upload.routes.js';
import { sitemapRouter } from './modules/products/sitemap.routes.js';
import { errorHandler, notFoundHandler } from './core/errors/handler.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(pinoHttp({ logger, genReqId: (req) => (req.headers['x-request-id'] as string) || randomUUID() }));
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(corsMiddleware);
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(sanitize);
  app.use(hpp());
  app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR), { maxAge: '30d', immutable: true }));

  app.get('/', (_req, res) => { res.json({ success: true, data: { name: 'Soul Outfits API', status: 'running', health: '/api/v1/health', products: '/api/v1/products' } }); });
  app.use(sitemapRouter);
  const api = express.Router();
  api.use(apiLimiter);
  api.get('/health', (_req, res) => {
    res.json({ success: true, data: { status: 'ok', db: mongoose.connection.readyState === 1, time: new Date().toISOString() } });
  });
  api.use('/auth', authRouter);
  api.use('/categories', publicCategoryRouter);
  api.use('/products', publicProductRouter);
  api.use('/orders', publicOrderRouter);
  api.use('/settings', publicSettingsRouter);
  api.use('/admin/uploads', adminUploadRouter);
  api.use('/admin/admins', adminsRouter);
  api.use('/admin/categories', adminCategoryRouter);
  api.use('/admin/products', adminProductRouter);
  api.use('/admin/orders', adminOrderRouter);
  api.use('/admin/settings', adminSettingsRouter);
  api.use('/admin/customers', adminCustomerRouter);
  api.use('/admin/analytics', adminAnalyticsRouter);
  app.use('/api/v1', api);
  app.use('/v1', api); // same API without the /api prefix, in case the host strips the mount prefix (Vercel Services)

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
