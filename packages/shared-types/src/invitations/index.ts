import { z } from 'zod';

export const TenantMembershipRoleSchema = z.enum([
  'merchant_owner',
  'merchant_admin',
  'store_manager',
  'store_staff',
]);
export type TenantMembershipRole = z.infer<typeof TenantMembershipRoleSchema>;

export const CreateInvitationSchema = z.object({
  email: z.string().email(),
  role: TenantMembershipRoleSchema,
});
export type CreateInvitationRequest = z.infer<typeof CreateInvitationSchema>;

export const InvitationSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  email: z.string().email(),
  role: TenantMembershipRoleSchema,
  invited_by: z.string().uuid(),
  inviter_name: z.string().optional(),
  expires_at: z.string(),
  accepted_at: z.string().nullable(),
  created_at: z.string(),
});
export type Invitation = z.infer<typeof InvitationSchema>;
