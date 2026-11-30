import { z } from 'zod';
export const categoryInput = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().max(500).optional(),
  coverImage: z.string().max(500).optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});
export const categoryPatch = categoryInput.partial();
export const reorderSchema = z.object({ ids: z.array(z.string()).min(1) });
