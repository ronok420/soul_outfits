import { Router } from 'express';
import { validate } from '../../core/middleware/validate.js';
import { requireAuth } from '../../core/middleware/auth.js';
import { imageUpload } from '../uploads/upload.middleware.js';
import * as s from './product.schema.js';
import * as c from './product.controller.js';

export const publicProductRouter = Router()
  .get('/', validate({ query: s.listQuery }), c.list)
  .get('/:slug', c.bySlug);

export const adminProductRouter = Router()
  .use(requireAuth)
  .get('/', validate({ query: s.adminListQuery }), c.adminList)
  .post('/', validate({ body: s.productInput }), c.create)
  .get('/:id', c.adminGet)
  .patch('/:id', validate({ body: s.productPatch }), c.update)
  .delete('/:id', c.remove)
  .post('/:id/duplicate', c.duplicate)
  .post('/:id/variants', validate({ body: s.variantInput }), c.addVariant)
  .patch('/:id/variants/:vid', validate({ body: s.variantPatch }), c.updateVariant)
  .delete('/:id/variants/:vid', c.removeVariant)
  .post('/:id/variants/:vid/images', imageUpload.array('images', 12), validate({ body: s.imageUploadBody }), c.addImages)
  .put('/:id/variants/:vid/images/order', validate({ body: s.imageOrderInput }), c.reorderImages)
  .patch('/:id/variants/:vid/images/:idx', validate({ body: s.imageMetaInput }), c.updateImage)
  .delete('/:id/variants/:vid/images/:idx', c.removeImage);
