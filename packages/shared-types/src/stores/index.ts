import { z } from 'zod';

export const StoreStatusSchema = z.enum(['draft', 'active', 'suspended', 'archived', 'deleted']);
export type StoreStatus = z.infer<typeof StoreStatusSchema>;

export const CreateStoreSchema = z.object({
  handle: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().min(1).max(160),
  currency: z.string().length(3),
  timezone: z.string().min(1).max(60),
  languages: z.array(z.string()).optional().default([]),
});
export type CreateStoreRequest = z.infer<typeof CreateStoreSchema>;

export const UpdateStoreSchema = z.object({
  name: z.string().min(1).max(160).optional(),
  currency: z.string().length(3).optional(),
  timezone: z.string().min(1).max(60).optional(),
  languages: z.array(z.string()).optional(),
  status: StoreStatusSchema.optional(),
});
export type UpdateStoreRequest = z.infer<typeof UpdateStoreSchema>;

export const StoreSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  handle: z.string(),
  name: z.string(),
  currency: z.string(),
  timezone: z.string(),
  languages: z.array(z.string()),
  status: StoreStatusSchema,
  created_at: z.string(),
});
export type Store = z.infer<typeof StoreSchema>;

export const DomainSslStatusSchema = z.enum(['pending', 'provisioning', 'active', 'failed']);
export type DomainSslStatus = z.infer<typeof DomainSslStatusSchema>;

export const CreateDomainSchema = z.object({
  domain: z.string().min(1),
  is_primary: z.boolean().optional().default(false),
});
export type CreateDomainRequest = z.infer<typeof CreateDomainSchema>;

export const DomainSchema = z.object({
  id: z.string().uuid(),
  store_id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  domain: z.string(),
  is_primary: z.boolean(),
  ssl_status: DomainSslStatusSchema,
  verified_at: z.string().nullable(),
  created_at: z.string(),
});
export type Domain = z.infer<typeof DomainSchema>;
