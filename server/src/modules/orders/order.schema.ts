import { z } from 'zod';
import { DISTRICTS } from '../../core/utils/districts.js';
import { ORDER_STATUSES } from './order.model.js';

export const normalizePhone = (p: string) => p.replace(/[\s-]/g, '').replace(/^\+?880/, '0');
export const phoneSchema = z.string().transform(normalizePhone).pipe(z.string().regex(/^01[3-9]\d{8}$/, 'Enter a valid Bangladeshi mobile number'));

export const createOrderSchema = z.object({
  items: z.array(z.object({
    productId: z.string().min(1),
    color: z.string().min(1),
    size: z.string().min(1),
    quantity: z.number().int().min(1).max(10),
    // any price sent by the client is ignored by design
  })).min(1).max(30),
  customer: z.object({
    name: z.string().trim().min(2).max(80),
    phone: phoneSchema,
    altPhone: z.union([phoneSchema, z.literal('')]).optional(),
    district: z.enum(DISTRICTS as [string, ...string[]]),
    area: z.string().trim().min(2).max(80),
    address: z.string().trim().min(8).max(300),
    note: z.string().trim().max(300).optional(),
  }),
  source: z.enum(['web', 'whatsapp']).default('web'),
}).strict();

export const trackQuery = z.object({ orderNumber: z.string().trim().toUpperCase().min(3), phone: phoneSchema });

export const adminListQuery = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  from: z.string().optional(), to: z.string().optional(),
  q: z.string().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export const statusInput = z.object({ status: z.enum(ORDER_STATUSES), note: z.string().max(300).optional() });
export const bulkStatusInput = statusInput.extend({ ids: z.array(z.string()).min(1).max(100) });
export const editOrderInput = z.object({
  customer: createOrderSchema.shape.customer.partial().optional(),
  items: createOrderSchema.shape.items.optional(),
  adminNotes: z.string().max(1000).optional(),
});
