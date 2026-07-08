import { z } from 'zod';

export const CampaignStatusSchema = z.enum(['draft', 'scheduled', 'sending', 'sent', 'cancelled']);
export type CampaignStatus = z.infer<typeof CampaignStatusSchema>;

export const EmailCampaignSchema = z.object({
  id: z.string().uuid(),
  store_id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  name: z.string(),
  subject: z.string(),
  body_html: z.string(),
  status: CampaignStatusSchema,
  recipient_filter: z.record(z.unknown()),
  scheduled_at: z.string().nullable(),
  sent_at: z.string().nullable(),
  sent_count: z.number().int(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type EmailCampaign = z.infer<typeof EmailCampaignSchema>;

export const CreateEmailCampaignSchema = z.object({
  name: z.string().min(1),
  subject: z.string().min(1),
  body_html: z.string().min(1),
  recipient_filter: z.record(z.unknown()).optional(),
  scheduled_at: z.string().datetime().optional(),
});
export type CreateEmailCampaign = z.infer<typeof CreateEmailCampaignSchema>;
