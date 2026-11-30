import { Router } from 'express';
import { validate } from '../../core/middleware/validate.js';
import { requireAuth } from '../../core/middleware/auth.js';
import { categoryInput, categoryPatch, reorderSchema } from './category.schema.js';
import * as c from './category.controller.js';

export const publicCategoryRouter = Router().get('/', c.listPublic);
export const adminCategoryRouter = Router()
  .use(requireAuth)
  .get('/', c.listAll)
  .post('/', validate({ body: categoryInput }), c.create)
  .put('/reorder', validate({ body: reorderSchema }), c.reorder)
  .patch('/:id', validate({ body: categoryPatch }), c.update)
  .delete('/:id', c.remove);
