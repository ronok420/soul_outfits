import multer from 'multer';
import { AppError } from '../../core/errors/AppError.js';

const OK = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 12 },
  fileFilter: (_req, file, cb) => (OK.has(file.mimetype) ? cb(null, true) : cb(AppError.badRequest('Only JPG, PNG or WebP images allowed') as any)),
});
