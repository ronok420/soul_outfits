import { z } from 'zod';

export const listQuery = z.object({
  category: z.string().optional(),
  color: z.string().optional(),
  size: z.string().optional(),
  q: z.string().max(80).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sort: z.enum(['newest', 'price-asc', 'price-desc', 'featured']).default('featured'),
  featured: z.enum(['true', 'false']).optional(),
  isNewArrival: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(12),
});
export const adminListQuery = listQuery.extend({ includeInactive: z.enum(['true', 'false']).optional(), limit: z.coerce.number().int().min(1).max(100).default(20) });

const sizeStock = z.object({ size: z.string().trim().min(1).max(8), stock: z.number().int().min(0) });
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const productInput = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().min(1),
  description: z.string().max(4000).optional(),
  fabric: z.string().max(300).optional(),
  fit: z.string().max(300).optional(),
  careInstructions: z.string().max(600).optional(),
  basePrice: z.number().min(0),
  compareAtPrice: z.number().min(0).nullable().optional(),
  tags: z.array(z.string().max(40)).max(20).optional(),
  isFeatured: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});
export const productPatch = productInput.partial();
export const variantInput = z.object({ colorName: z.string().trim().min(1).max(40), colorHex: hex, sizes: z.array(sizeStock).default([]) });
export const variantPatch = variantInput.partial();
export const imageOrderInput = z.object({ order: z.array(z.number().int().min(0)).min(1) }); // permutation of current indexes
export const imageMetaInput = z.object({ type: z.enum(['main', 'live']).optional(), alt: z.string().max(200).optional() });
export const imageUploadBody = z.object({ type: z.enum(['main', 'live']).default('live') });
