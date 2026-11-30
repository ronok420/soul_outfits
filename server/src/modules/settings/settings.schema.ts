import { z } from 'zod';
export const updateSettingsSchema = z.object({
  deliveryCharges: z.object({ insideDhaka: z.number().min(0), outsideDhaka: z.number().min(0) }).optional(),
  freeDeliveryThreshold: z.number().min(0).nullable().optional(),
  sizes: z.array(z.string().trim().min(1).max(8)).min(1).optional(),
  heroSlides: z.array(z.object({ image: z.string(), headline: z.string().max(120), subline: z.string().max(240).optional(), link: z.string().optional() })).optional(),
  announcementBar: z.string().max(200).optional(),
  storePhone: z.string().max(30).optional(),
  whatsappNumber: z.string().max(30).optional(),
  facebookUrl: z.string().max(300).optional(),
  messengerUrl: z.string().max(300).optional(),
  address: z.string().max(300).optional(),
  sizeChart: z.array(z.object({ size: z.string(), chest: z.string().optional(), length: z.string().optional(), shoulder: z.string().optional(), sleeve: z.string().optional() })).optional(),
  fitFinderRules: z.array(z.object({ maxHeightCm: z.number(), maxWeightKg: z.number(), size: z.string() })).optional(),
});
