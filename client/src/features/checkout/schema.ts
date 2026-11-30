import { z } from 'zod';
import { DISTRICTS } from '@/shared/lib/districts';

/** Mirrors server/src/modules/orders/order.schema.ts */
export const normalizePhone = (p: string) => p.replace(/[\s-]/g, '').replace(/^\+?880/, '0');
const phone = z.string().min(1, 'Phone is required').transform(normalizePhone).pipe(z.string().regex(/^01[3-9]\d{8}$/, 'Enter a valid mobile number, e.g. 01712345678'));
export const checkoutSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(80),
  phone,
  altPhone: z.string().transform(normalizePhone).pipe(z.union([z.literal(''), z.string().regex(/^01[3-9]\d{8}$/, 'Enter a valid mobile number')])).optional(),
  district: z.enum(DISTRICTS as [string, ...string[]], { message: 'Choose your district' }),
  area: z.string().trim().min(2, 'Enter your area or thana').max(80),
  address: z.string().trim().min(8, 'Enter your full address (house, road, landmark)').max(300),
  note: z.string().trim().max(300).optional(),
});
export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutValues = z.output<typeof checkoutSchema>;
