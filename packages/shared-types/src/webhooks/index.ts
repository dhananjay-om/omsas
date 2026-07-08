import { z } from 'zod';

export const WebhookEndpointSchema = z.object({
  id: z.string().uuid(),
  store_id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  url: z.string().url(),
  events: z.array(z.string()),
  secret: z.string(),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type WebhookEndpoint = z.infer<typeof WebhookEndpointSchema>;

export const WebhookDeliverySchema = z.object({
  id: z.string().uuid(),
  webhook_endpoint_id: z.string().uuid(),
  event_type: z.string(),
  status: z.string(),
  response_status: z.number().nullable(),
  attempt_count: z.number().int(),
  delivered_at: z.string().nullable(),
  created_at: z.string(),
});
export type WebhookDelivery = z.infer<typeof WebhookDeliverySchema>;

export const CreateWebhookEndpointSchema = z.object({
  url: z.string().url(),
  events: z.array(z.string()).min(1),
  secret: z.string().optional(),
});
export type CreateWebhookEndpoint = z.infer<typeof CreateWebhookEndpointSchema>;

export const UpdateWebhookEndpointSchema = CreateWebhookEndpointSchema.partial().extend({
  is_active: z.boolean().optional(),
});
export type UpdateWebhookEndpoint = z.infer<typeof UpdateWebhookEndpointSchema>;
