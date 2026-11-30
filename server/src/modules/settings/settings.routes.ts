import { Router } from 'express';
import { validate } from '../../core/middleware/validate.js';
import { requireAuth, requireRole } from '../../core/middleware/auth.js';
import { updateSettingsSchema } from './settings.schema.js';
import * as c from './settings.controller.js';

export const publicSettingsRouter = Router().get('/public', c.publicSettings);
export const adminSettingsRouter = Router()
  .use(requireAuth)
  .get('/', c.adminGet)
  .put('/', requireRole('owner'), validate({ body: updateSettingsSchema }), c.adminUpdate);
