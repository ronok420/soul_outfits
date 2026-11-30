import { Router } from 'express';
import { validate } from '../../core/middleware/validate.js';
import { loginLimiter } from '../../core/middleware/rateLimit.js';
import { requireAuth, requireRole } from '../../core/middleware/auth.js';
import { changePasswordSchema, createAdminSchema, loginSchema } from './auth.schema.js';
import * as c from './auth.controller.js';

export const authRouter = Router()
  .post('/login', loginLimiter, validate({ body: loginSchema }), c.login)
  .post('/logout', c.logout)
  .post('/refresh', c.refresh)
  .get('/me', requireAuth, c.me)
  .post('/change-password', requireAuth, loginLimiter, validate({ body: changePasswordSchema }), c.changePassword);

export const adminsRouter = Router()
  .use(requireAuth, requireRole('owner'))
  .get('/', c.listAdmins)
  .post('/', validate({ body: createAdminSchema }), c.createAdmin)
  .delete('/:id', c.removeAdmin);
