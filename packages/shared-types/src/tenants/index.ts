import { z } from 'zod';

import { UuidSchema } from '../common/index.js';

export const TenantSchema = z.object({
  id: UuidSchema,
  name: z.string(),
  status: z.enum(['active', 'suspended', 'archived']),
  created_at: z.string(),
});
export type Tenant = z.infer<typeof TenantSchema>;

export const StoreSchema = z.object({
  id: UuidSchema,
  tenant_id: UuidSchema,
  handle: z.string(),
  name: z.string(),
  currency: z.string().length(3),
  timezone: z.string(),
  status: z.enum(['draft', 'active', 'suspended', 'archived', 'deleted']),
  created_at: z.string(),
});
export type Store = z.infer<typeof StoreSchema>;

export const TenantMembershipRoleSchema = z.enum([
  'merchant_owner',
  'merchant_admin',
  'store_manager',
  'store_staff',
]);
export type TenantMembershipRole = z.infer<typeof TenantMembershipRoleSchema>;
