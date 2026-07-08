import { z } from 'zod';

export const DiscountApplicationSchema = z.enum(['automatic', 'code']);
export type DiscountApplication = z.infer<typeof DiscountApplicationSchema>;

export const DiscountScopeSchema = z.enum(['order', 'products', 'collections']);
export type DiscountScope = z.infer<typeof DiscountScopeSchema>;

export const DiscountValueTypeSchema = z.enum(['percentage', 'fixed_amount', 'free_shipping']);
export type DiscountValueType = z.infer<typeof DiscountValueTypeSchema>;

// Create request
export const CreateDiscountSchema = z.object({
  title: z.string().min(1).max(255),
  code: z.string().max(60).nullable().optional(),
  type: DiscountValueTypeSchema,
  value: z.number().min(0),
  application: DiscountApplicationSchema,
  scope: DiscountScopeSchema,
  min_order_amount: z.number().min(0).nullable().optional(),
  usage_limit: z.number().int().min(1).nullable().optional(),
  per_customer_limit: z.number().int().min(1).optional(),
  starts_at: z.string().nullable().optional(),
  ends_at: z.string().nullable().optional(),
  is_active: z.boolean().optional(),
});
export type CreateDiscountRequest = z.infer<typeof CreateDiscountSchema>;

export const UpdateDiscountSchema = CreateDiscountSchema.partial();
export type UpdateDiscountRequest = z.infer<typeof UpdateDiscountSchema>;

// Linked product/collection shapes
export const DiscountProductSchema = z.object({
  product_id: z.string().uuid(),
  product: z.object({
    id: z.string().uuid(),
    title: z.string(),
    handle: z.string(),
  }),
});
export type DiscountProduct = z.infer<typeof DiscountProductSchema>;

export const DiscountCollectionSchema = z.object({
  collection_id: z.string().uuid(),
  collection: z.object({
    id: z.string().uuid(),
    title: z.string(),
    handle: z.string(),
  }),
});
export type DiscountCollection = z.infer<typeof DiscountCollectionSchema>;

// Full discount shape
export const DiscountSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  code: z.string().nullable(),
  type: DiscountValueTypeSchema,
  value: z.number(),
  application: DiscountApplicationSchema,
  scope: DiscountScopeSchema,
  min_order_amount: z.number().nullable(),
  usage_limit: z.number().nullable(),
  per_customer_limit: z.number(),
  usage_count: z.number(),
  starts_at: z.string().nullable(),
  ends_at: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
  _count: z
    .object({
      products: z.number(),
      collections: z.number(),
      usages: z.number(),
    })
    .optional(),
  products: z.array(DiscountProductSchema).optional(),
  collections: z.array(DiscountCollectionSchema).optional(),
});
export type Discount = z.infer<typeof DiscountSchema>;
