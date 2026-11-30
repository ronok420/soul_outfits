import { Router } from 'express';
import { validate } from '../../core/middleware/validate.js';
import { orderLimiter } from '../../core/middleware/rateLimit.js';
import { requireAuth } from '../../core/middleware/auth.js';
import * as s from './order.schema.js';
import * as c from './order.controller.js';

export const publicOrderRouter = Router()
  .post('/', orderLimiter, validate({ body: s.createOrderSchema }), c.create)
  .get('/track', validate({ query: s.trackQuery }), c.track);

export const adminOrderRouter = Router()
  .use(requireAuth)
  .get('/', validate({ query: s.adminListQuery }), c.list)
  .get('/export.csv', c.exportCsv)
  .get('/badge', c.newCount)
  .patch('/bulk-status', validate({ body: s.bulkStatusInput }), c.bulk)
  .get('/:id', c.get)
  .get('/:id/invoice', c.invoice)
  .patch('/:id/status', validate({ body: s.statusInput }), c.setStatus)
  .patch('/:id', validate({ body: s.editOrderInput }), c.edit);
