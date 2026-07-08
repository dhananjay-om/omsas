import { z } from 'zod';

export const ShippingRateSchema = z.object({
  id: z.string().uuid(),
  zone_id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  name: z.string(),
  carrier: z.string(),
  price: z.string(),
  min_weight: z.string().nullable(),
  max_weight: z.string().nullable(),
  min_order_amount: z.string().nullable(),
  estimated_days: z.number().int().nullable(),
  is_active: z.boolean(),
  created_at: z.string(),
});
export type ShippingRate = z.infer<typeof ShippingRateSchema>;

export const ShippingZoneSchema = z.object({
  id: z.string().uuid(),
  store_id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  name: z.string(),
  countries: z.array(z.string()),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
  rates: z.array(ShippingRateSchema).optional(),
});
export type ShippingZone = z.infer<typeof ShippingZoneSchema>;

export const CreateShippingZoneSchema = z.object({
  name: z.string(),
  countries: z.array(z.string()),
  is_active: z.boolean().optional(),
});
export type CreateShippingZone = z.infer<typeof CreateShippingZoneSchema>;

export const CreateShippingRateSchema = z.object({
  name: z.string(),
  carrier: z.string().optional(),
  price: z.number().nonnegative(),
  min_weight: z.number().optional(),
  max_weight: z.number().optional(),
  min_order_amount: z.number().optional(),
  estimated_days: z.number().int().optional(),
  is_active: z.boolean().optional(),
});
export type CreateShippingRate = z.infer<typeof CreateShippingRateSchema>;

export const ShippingCalculationResultSchema = z.object({
  rates: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      carrier: z.string(),
      price: z.string(),
      estimated_days: z.number().nullable(),
    }),
  ),
});
export type ShippingCalculationResult = z.infer<typeof ShippingCalculationResultSchema>;
