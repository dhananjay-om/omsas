import { z } from 'zod';

import { EmailSchema, UuidSchema } from '../common/index.js';

export const UserSchema = z.object({
  id: UuidSchema,
  email: EmailSchema,
  full_name: z.string(),
  email_verified_at: z.string().nullable(),
  mfa_enabled: z.boolean(),
  created_at: z.string(),
});
export type User = z.infer<typeof UserSchema>;

export const UpdateUserRequestSchema = z.object({
  full_name: z.string().min(1).max(120).optional(),
});
export type UpdateUserRequest = z.infer<typeof UpdateUserRequestSchema>;
