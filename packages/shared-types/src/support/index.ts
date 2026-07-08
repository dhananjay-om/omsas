import { z } from 'zod';

export const TicketStatusSchema = z.enum(['open', 'in_progress', 'resolved', 'closed']);
export type TicketStatus = z.infer<typeof TicketStatusSchema>;

export const TicketPrioritySchema = z.enum(['low', 'medium', 'high', 'critical']);
export type TicketPriority = z.infer<typeof TicketPrioritySchema>;

export const SupportTicketSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  subject: z.string(),
  body: z.string(),
  status: TicketStatusSchema,
  priority: TicketPrioritySchema,
  created_at: z.string(),
  updated_at: z.string(),
});
export type SupportTicket = z.infer<typeof SupportTicketSchema>;

export const CreateSupportTicketSchema = z.object({
  subject: z.string().min(1).max(320),
  body: z.string().min(1),
  priority: TicketPrioritySchema.optional(),
});
export type CreateSupportTicket = z.infer<typeof CreateSupportTicketSchema>;
