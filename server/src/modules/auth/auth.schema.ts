import { z } from 'zod';
export const loginSchema = z.object({ email: z.string().email().toLowerCase(), password: z.string().min(1).max(200) });
export const createAdminSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().email().toLowerCase(),
  password: z.string().min(10).max(200),
  role: z.enum(['owner', 'staff']).default('staff'),
});

export const changePasswordSchema = z.object({ current: z.string().min(1).max(200), next: z.string().min(10, 'Use at least 10 characters').max(200) });
