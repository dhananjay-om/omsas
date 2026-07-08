import { z } from 'zod';

// Enums
export const OrderStatusSchema = z.enum(['pending', 'authorized', 'paid', 'fulfilled', 'delivered', 'cancelled', 'refunded', 'partially_refunded', 'returned']);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const FulfillmentStatusSchema = z.enum(['pending', 'open', 'shipped', 'delivered', 'success', 'cancelled', 'error', 'failure']);
export type FulfillmentStatus = z.infer<typeof FulfillmentStatusSchema>;

export const ReturnStatusSchema = z.enum(['requested', 'approved', 'received', 'refunded', 'rejected']);
export type ReturnStatus = z.infer<typeof ReturnStatusSchema>;

export const DiscountTypeSchema = z.enum(['percentage', 'fixed_amount', 'free_shipping']);
export type DiscountType = z.infer<typeof DiscountTypeSchema>;

export const CartStatusSchema = z.enum(['open', 'completed', 'abandoned']);
export type CartStatus = z.infer<typeof CartStatusSchema>;

export const InventoryMovementTypeSchema = z.enum(['sale', 'return', 'transfer_in', 'transfer_out', 'adjustment', 'purchase', 'damage']);
export type InventoryMovementType = z.infer<typeof InventoryMovementTypeSchema>;

export const LocationTypeSchema = z.enum(['warehouse', 'retail', 'dropshipper', 'virtual']);
export type LocationType = z.infer<typeof LocationTypeSchema>;

// Customer Order Summary (used in customer detail view)
export const CustomerOrderSummarySchema = z.object({
  id: z.string().uuid(),
  order_number: z.number(),
  status: z.string(),
  payment_method: z.string(),
  total: z.string(),
  currency: z.string(),
  created_at: z.string(),
  line_item_count: z.number(),
});
export type CustomerOrderSummary = z.infer<typeof CustomerOrderSummarySchema>;

// Customer
export const CreateCustomerSchema = z.object({
  email: z.string().email(),
  first_name: z.string().max(160).optional(),
  last_name: z.string().max(160).optional(),
  phone: z.string().max(40).optional(),
  accepts_marketing: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional(),
});
export type CreateCustomerRequest = z.infer<typeof CreateCustomerSchema>;

export const UpdateCustomerSchema = CreateCustomerSchema.partial();
export type UpdateCustomerRequest = z.infer<typeof UpdateCustomerSchema>;

export const CustomerSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  store_id: z.string().uuid(),
  email: z.string(),
  first_name: z.string().nullable(),
  last_name: z.string().nullable(),
  phone: z.string().nullable(),
  accepts_marketing: z.boolean(),
  tags: z.array(z.string()),
  notes: z.string().nullable(),
  total_orders: z.number(),
  total_spent: z.string(), // Decimal
  created_at: z.string(),
});
export type Customer = z.infer<typeof CustomerSchema>;

export const CustomerAddressSchema = z.object({
  id: z.string().uuid(),
  customer_id: z.string().uuid(),
  address1: z.string(),
  address2: z.string().nullable(),
  city: z.string(),
  country_code: z.string(),
  province: z.string().nullable(),
  zip: z.string().nullable(),
  phone: z.string().nullable(),
  first_name: z.string().nullable(),
  last_name: z.string().nullable(),
  company: z.string().nullable(),
  is_default: z.boolean(),
  created_at: z.string(),
});
export type CustomerAddress = z.infer<typeof CustomerAddressSchema>;

export const CreateAddressSchema = z.object({
  address1: z.string().min(1).max(320),
  address2: z.string().optional(),
  city: z.string().min(1).max(160),
  country_code: z.string().length(2),
  province: z.string().optional(),
  zip: z.string().optional(),
  phone: z.string().optional(),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  company: z.string().optional(),
  is_default: z.boolean().optional(),
});
export type CreateAddressRequest = z.infer<typeof CreateAddressSchema>;

// Discount Code
export const CreateDiscountCodeSchema = z.object({
  code: z.string().min(1).max(60).regex(/^[A-Z0-9_-]+$/),
  type: DiscountTypeSchema,
  value: z.number().min(0),
  min_order_amount: z.number().min(0).optional(),
  usage_limit: z.number().int().min(1).optional(),
  applies_to_ids: z.array(z.string().uuid()).optional(),
  starts_at: z.string().datetime(),
  ends_at: z.string().datetime().optional(),
  is_active: z.boolean().optional(),
});
export type CreateDiscountCodeRequest = z.infer<typeof CreateDiscountCodeSchema>;

export const UpdateDiscountCodeSchema = CreateDiscountCodeSchema.partial();
export type UpdateDiscountCodeRequest = z.infer<typeof UpdateDiscountCodeSchema>;

export const DiscountCodeSchema = z.object({
  id: z.string().uuid(),
  store_id: z.string().uuid(),
  code: z.string(),
  type: DiscountTypeSchema,
  value: z.string(),
  usage_count: z.number(),
  is_active: z.boolean(),
  starts_at: z.string(),
  ends_at: z.string().nullable(),
  created_at: z.string(),
});
export type DiscountCode = z.infer<typeof DiscountCodeSchema>;

// Cart
export const CartItemSchema = z.object({
  id: z.string().uuid(),
  cart_id: z.string().uuid(),
  variant_id: z.string().uuid(),
  product_id: z.string().uuid(),
  title: z.string(),
  variant_title: z.string().nullable(),
  price: z.string(),
  quantity: z.number(),
  image_url: z.string().nullable(),
});
export type CartItem = z.infer<typeof CartItemSchema>;

export const CartSchema = z.object({
  id: z.string().uuid(),
  store_id: z.string().uuid(),
  session_id: z.string(),
  email: z.string().nullable(),
  status: CartStatusSchema,
  discount_code: z.string().nullable(),
  discount_amount: z.string(),
  subtotal: z.string(),
  tax_amount: z.string(),
  shipping_amount: z.string(),
  total: z.string(),
  items: z.array(CartItemSchema),
  created_at: z.string(),
});
export type Cart = z.infer<typeof CartSchema>;

// Order
export const OrderLineItemSchema = z.object({
  id: z.string().uuid(),
  order_id: z.string().uuid(),
  tenant_id: z.string().uuid().optional(),
  store_id: z.string().uuid().optional(),
  product_id: z.string().uuid().nullable().optional(),
  variant_id: z.string().uuid().nullable().optional(),
  title: z.string(),
  variant_title: z.string().nullable(),
  sku: z.string().nullable(),
  quantity: z.number(),
  fulfilled_quantity: z.number(),
  price: z.string(),
  total_discount: z.string(),
  requires_shipping: z.boolean(),
  is_gift_card: z.boolean().optional(),
  image_url: z.string().nullable().optional(),
});
export type OrderLineItem = z.infer<typeof OrderLineItemSchema>;

export const OrderEventSchema = z.object({
  id: z.string().uuid(),
  order_id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  type: z.string(),
  body: z.string(),
  actor_id: z.string().uuid().nullable(),
  created_at: z.string(),
});
export type OrderEvent = z.infer<typeof OrderEventSchema>;

// Lightweight fulfillment representation embedded in order responses
export const OrderFulfillmentSchema = z.object({
  id: z.string().uuid(),
  order_id: z.string().uuid(),
  tenant_id: z.string().uuid().optional(),
  store_id: z.string().uuid().optional(),
  status: z.string(),
  tracking_company: z.string().nullable(),
  tracking_number: z.string().nullable(),
  tracking_url: z.string().nullable(),
  notes: z.string().nullable().optional(),
  shipped_at: z.string().nullable().optional(),
  delivered_at: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string().optional(),
});
export type OrderFulfillment = z.infer<typeof OrderFulfillmentSchema>;

export const CreateOrderLineItemSchema = z.object({
  product_id: z.string().uuid().optional(),
  variant_id: z.string().uuid().optional(),
  title: z.string().min(1).max(320),
  variant_title: z.string().optional(),
  sku: z.string().optional(),
  quantity: z.number().int().min(1),
  price: z.number().min(0),
  requires_shipping: z.boolean().optional(),
  image_url: z.string().optional(),
});
export type CreateOrderLineItemRequest = z.infer<typeof CreateOrderLineItemSchema>;

export const CreateOrderSchema = z.object({
  email: z.string().email(),
  customer_id: z.string().uuid().optional(),
  cart_id: z.string().uuid().optional(),
  currency: z.string().length(3),
  line_items: z.array(CreateOrderLineItemSchema).min(1),
  discount_amount: z.number().min(0).optional(),
  discount_code: z.string().optional(),
  shipping_amount: z.number().min(0).optional(),
  tax_amount: z.number().min(0).optional(),
  shipping_name: z.string().optional(),
  shipping_address1: z.string().optional(),
  shipping_city: z.string().optional(),
  shipping_country_code: z.string().optional(),
  notes: z.string().optional(),
});
export type CreateOrderRequest = z.infer<typeof CreateOrderSchema>;

export const OrderSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  store_id: z.string().uuid(),
  customer_id: z.string().uuid().nullable().optional(),
  cart_id: z.string().uuid().nullable().optional(),
  order_number: z.number(),
  email: z.string(),
  status: OrderStatusSchema,
  currency: z.string(),
  subtotal: z.string(),
  discount_amount: z.string(),
  tax_amount: z.string(),
  shipping_amount: z.string(),
  total: z.string(),
  discount_code: z.string().nullable(),
  shipping_name: z.string().nullable().optional(),
  shipping_address1: z.string().nullable().optional(),
  shipping_address2: z.string().nullable().optional(),
  shipping_city: z.string().nullable().optional(),
  shipping_province: z.string().nullable().optional(),
  shipping_country_code: z.string().nullable().optional(),
  shipping_zip: z.string().nullable().optional(),
  shipping_phone: z.string().nullable().optional(),
  notes: z.string().nullable(),
  tags: z.array(z.string()).optional(),
  metadata: z.record(z.unknown()).optional(),
  cancelled_at: z.string().nullable(),
  cancel_reason: z.string().nullable(),
  fulfilled_at: z.string().nullable(),
  line_items: z.array(OrderLineItemSchema).optional(),
  events: z.array(OrderEventSchema).optional(),
  fulfillments: z.array(OrderFulfillmentSchema).optional(),
  line_item_count: z.number().optional(),
  created_at: z.string(),
  updated_at: z.string().optional(),
});
export type Order = z.infer<typeof OrderSchema>;

export const OrderListItemSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  store_id: z.string().uuid(),
  customer_id: z.string().uuid().nullable().optional(),
  order_number: z.number(),
  email: z.string(),
  status: OrderStatusSchema,
  currency: z.string(),
  subtotal: z.string(),
  discount_amount: z.string(),
  tax_amount: z.string(),
  shipping_amount: z.string(),
  total: z.string(),
  discount_code: z.string().nullable(),
  cancelled_at: z.string().nullable(),
  fulfilled_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string().optional(),
  line_item_count: z.number(),
});
export type OrderListItem = z.infer<typeof OrderListItemSchema>;

// Fulfillment
export const CreateFulfillmentSchema = z.object({
  items: z.array(z.object({ line_item_id: z.string().uuid(), quantity: z.number().int().min(1) })),
  location_id: z.string().uuid().optional(),
  tracking_company: z.string().optional(),
  tracking_number: z.string().optional(),
  tracking_url: z.string().optional(),
  notes: z.string().optional(),
});
export type CreateFulfillmentRequest = z.infer<typeof CreateFulfillmentSchema>;

export const FulfillmentSchema = z.object({
  id: z.string().uuid(),
  order_id: z.string().uuid(),
  status: FulfillmentStatusSchema,
  tracking_company: z.string().nullable(),
  tracking_number: z.string().nullable(),
  tracking_url: z.string().nullable(),
  shipped_at: z.string().nullable().optional(),
  delivered_at: z.string().nullable().optional(),
  created_at: z.string(),
});
export type Fulfillment = z.infer<typeof FulfillmentSchema>;

// Invoice
export const InvoiceStatusSchema = z.enum(['draft', 'issued', 'void']);
export type InvoiceStatus = z.infer<typeof InvoiceStatusSchema>;

export const InvoiceSchema = z.object({
  id: z.string().uuid(),
  order_id: z.string().uuid(),
  store_id: z.string().uuid(),
  invoice_number: z.string(),
  status: InvoiceStatusSchema,
  issued_at: z.string().nullable(),
  voided_at: z.string().nullable(),
  created_at: z.string(),
});
export type Invoice = z.infer<typeof InvoiceSchema>;

// Return
export const CreateReturnSchema = z.object({
  reason: z.string().min(1).max(320),
  notes: z.string().optional(),
  restock: z.boolean().optional(),
  items: z.array(z.object({ line_item_id: z.string().uuid(), quantity: z.number().int().min(1), reason: z.string().optional() })),
});
export type CreateReturnRequest = z.infer<typeof CreateReturnSchema>;

export const ReturnSchema = z.object({
  id: z.string().uuid(),
  order_id: z.string().uuid(),
  status: ReturnStatusSchema,
  reason: z.string(),
  refund_amount: z.string().nullable(),
  restock: z.boolean(),
  created_at: z.string(),
});
export type OrderReturn = z.infer<typeof ReturnSchema>;

// Location
export const CreateLocationSchema = z.object({
  name: z.string().min(1).max(160),
  type: LocationTypeSchema.optional(),
  address1: z.string().optional(),
  city: z.string().optional(),
  country_code: z.string().length(2).optional(),
  is_default: z.boolean().optional(),
});
export type CreateLocationRequest = z.infer<typeof CreateLocationSchema>;

export const LocationSchema = z.object({
  id: z.string().uuid(),
  store_id: z.string().uuid(),
  name: z.string(),
  type: LocationTypeSchema,
  is_active: z.boolean(),
  is_default: z.boolean(),
  created_at: z.string(),
});
export type Location = z.infer<typeof LocationSchema>;
