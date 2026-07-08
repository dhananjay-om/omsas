import { z } from 'zod';

export const SubscriptionStatusSchema = z.enum(['trialing', 'active', 'past_due', 'cancelled', 'paused']);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

export const PaymentGatewaySchema = z.enum(['stripe', 'razorpay', 'paypal', 'cod']);
export type PaymentGateway = z.infer<typeof PaymentGatewaySchema>;

export const PaymentIntentStatusSchema = z.enum(['pending', 'processing', 'succeeded', 'failed', 'cancelled', 'refunded']);
export type PaymentIntentStatus = z.infer<typeof PaymentIntentStatusSchema>;

export const SubscriptionPlanSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  handle: z.string(),
  price_monthly: z.string(),
  price_yearly: z.string(),
  features: z.record(z.unknown()),
  max_products: z.number(),
  max_stores: z.number(),
  trial_days: z.number(),
  is_active: z.boolean(),
});
export type SubscriptionPlan = z.infer<typeof SubscriptionPlanSchema>;

export const SubscriptionSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  plan_id: z.string().uuid(),
  status: SubscriptionStatusSchema,
  billing_interval: z.string(),
  current_period_end: z.string(),
  trial_ends_at: z.string().nullable(),
  cancel_at_period_end: z.boolean(),
  plan: SubscriptionPlanSchema.optional(),
  created_at: z.string(),
});
export type Subscription = z.infer<typeof SubscriptionSchema>;

export const PaymentIntentSchema = z.object({
  id: z.string().uuid(),
  order_id: z.string().uuid().nullable(),
  amount: z.string(),
  currency: z.string(),
  status: PaymentIntentStatusSchema,
  gateway: PaymentGatewaySchema,
  gateway_payment_id: z.string().nullable(),
  client_secret: z.string().optional(),
  created_at: z.string(),
});
export type PaymentIntent = z.infer<typeof PaymentIntentSchema>;

export const CreatePaymentIntentSchema = z.object({
  store_id: z.string().uuid(),
  order_id: z.string().uuid().optional(),
  amount: z.number().min(0.01),
  currency: z.string().length(3),
  gateway: PaymentGatewaySchema,
  idempotency_key: z.string().optional(),
});
export type CreatePaymentIntentRequest = z.infer<typeof CreatePaymentIntentSchema>;
