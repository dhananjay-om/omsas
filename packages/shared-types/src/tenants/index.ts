import { z } from 'zod';

import { UuidSchema } from '../common/index.js';

export const TenantSchema = z.object({
  id: UuidSchema,
  name: z.string(),
  status: z.enum(['active', 'suspended', 'archived']),
  created_at: z.string(),
});
export type Tenant = z.infer<typeof TenantSchema>;
