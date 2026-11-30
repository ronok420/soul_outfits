import { Router } from 'express';
import { requireAuth } from '../../core/middleware/auth.js';
import { ok } from '../../core/utils/respond.js';
import { AppError } from '../../core/errors/AppError.js';
import { imageUpload } from './upload.middleware.js';
import { processImage } from './image.service.js';

/** Generic admin image upload (category covers, hero slides). Returns the largest WebP url. */
export const adminUploadRouter = Router().use(requireAuth).post('/', imageUpload.single('image'), async (req, res) => {
  if (!req.file) throw AppError.badRequest('No image uploaded');
  const out = await processImage(req.file.buffer, `misc/u${Date.now()}`);
  ok(res, { url: out.files.at(-1)!.webp, width: out.width, height: out.height, blurDataURL: out.blurDataURL }, undefined, 201);
});
