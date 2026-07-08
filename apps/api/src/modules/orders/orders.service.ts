import { Injectable, Logger } from '@nestjs/common';
import {
  Fulfillment,
  Order,
  OrderEvent,
  OrderLineItem,
  OrderStatus,
  Prisma,
} from '@prisma/client';
import { PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import {
  AddOrderNoteDto,
  CreateOrderDto,
  ListOrdersQueryDto,
  UpdateOrderDto,
} from './dto/index.js';

// ---- Output DTO interfaces ----

export interface OrderLineItemDto {
  id: string;
  order_id: string;
  tenant_id: string;
  store_id: string;
  product_id: string | null;
  variant_id: string | null;
  title: string;
  variant_title: string | null;
  sku: string | null;
  quantity: number;
  price: string;
  total_discount: string;
  fulfilled_quantity: number;
  requires_shipping: boolean;
  is_gift_card: boolean;
  image_url: string | null;
}

export interface OrderEventDto {
  id: string;
  order_id: string;
  tenant_id: string;
  type: string;
  body: string;
  actor_id: string | null;
  created_at: string;
}

export interface FulfillmentDto {
  id: string;
  order_id: string;
  tenant_id: string;
  store_id: string;
  status: string;
  tracking_company: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderDto {
  id: string;
  tenant_id: string;
  store_id: string;
  customer_id: string | null;
  cart_id: string | null;
  order_number: number;
  email: string;
  status: OrderStatus;
  currency: string;
  subtotal: string;
  discount_amount: string;
  tax_amount: string;
  shipping_amount: string;
  total: string;
  discount_code: string | null;
  shipping_name: string | null;
  shipping_address1: string | null;
  shipping_address2: string | null;
  shipping_city: string | null;
  shipping_province: string | null;
  shipping_country_code: string | null;
  shipping_zip: string | null;
  shipping_phone: string | null;
  notes: string | null;
  tags: string[];
  metadata: Record<string, unknown>;
  cancelled_at: string | null;
  cancel_reason: string | null;
  fulfilled_at: string | null;
  created_at: string;
  updated_at: string;
  line_items: OrderLineItemDto[];
  events: OrderEventDto[];
  fulfillments: FulfillmentDto[];
  line_item_count: number;
}

export interface OrderListItemDto {
  id: string;
  tenant_id: string;
  store_id: string;
  customer_id: string | null;
  cart_id: string | null;
  order_number: number;
  email: string;
  status: OrderStatus;
  currency: string;
  subtotal: string;
  discount_amount: string;
  tax_amount: string;
  shipping_amount: string;
  total: string;
  discount_code: string | null;
  cancelled_at: string | null;
  fulfilled_at: string | null;
  created_at: string;
  updated_at: string;
  line_item_count: number;
}

export interface OrderListResult {
  data: OrderListItemDto[];
  meta: { total: number; page: number; limit: number };
}

// ---- Internal Prisma payload types ----

type OrderWithDetails = Order & {
  line_items: OrderLineItem[];
  events: OrderEvent[];
  fulfillments: Fulfillment[];
};

type OrderWithCount = Order & {
  _count: { line_items: number };
};

// ---- Detail include (reused across create / update / findOne / transition) ----

const ORDER_DETAIL_INCLUDE = {
  line_items: true,
  events: { orderBy: { created_at: 'asc' as const } },
  fulfillments: { orderBy: { created_at: 'asc' as const } },
} satisfies Prisma.OrderInclude;

// ---- Valid state transitions ----

const TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  [OrderStatus.pending]: [OrderStatus.confirmed, OrderStatus.authorized, OrderStatus.paid, OrderStatus.cancelled],
  [OrderStatus.confirmed]: [OrderStatus.authorized, OrderStatus.paid, OrderStatus.cancelled],
  [OrderStatus.authorized]: [OrderStatus.paid, OrderStatus.cancelled],
  [OrderStatus.paid]: [
    OrderStatus.fulfilled,
    OrderStatus.partially_refunded,
    OrderStatus.refunded,
    OrderStatus.cancelled,
  ],
  [OrderStatus.fulfilled]: [OrderStatus.shipped, OrderStatus.delivered, OrderStatus.cancelled],
  [OrderStatus.shipped]: [OrderStatus.out_for_delivery, OrderStatus.delivered, OrderStatus.cancelled],
  [OrderStatus.out_for_delivery]: [OrderStatus.delivered, OrderStatus.cancelled],
  [OrderStatus.delivered]: [OrderStatus.returned],
  [OrderStatus.returned]: [OrderStatus.refunded],
};

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async list(
    tenantId: string,
    storeId: string,
    query: ListOrdersQueryDto,
  ): Promise<OrderListResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      const page = query.page ?? 1;
      const limit = query.limit ?? 25;
      const skip = (page - 1) * limit;

      const searchNumber = query.search !== undefined ? Number(query.search) : NaN;

      const where: Prisma.OrderWhereInput = {
        tenant_id: tenantId,
        store_id: storeId,
        ...(query.status !== undefined && { status: query.status }),
        ...(query.customer_id !== undefined && { customer_id: query.customer_id }),
        ...(query.search !== undefined && {
          OR: [
            { email: { contains: query.search, mode: Prisma.QueryMode.insensitive } },
            ...(!isNaN(searchNumber) ? [{ order_number: searchNumber }] : []),
          ],
        }),
      };

      const [total, orders] = await Promise.all([
        tx.order.count({ where }),
        tx.order.findMany({
          where,
          include: { _count: { select: { line_items: true } } },
          skip,
          take: limit,
          orderBy: { created_at: 'desc' },
        }),
      ]);

      return {
        data: (orders as OrderWithCount[]).map((o) => this.toListItemDto(o)),
        meta: { total, page, limit },
      };
    });
  }

  async findOne(tenantId: string, storeId: string, id: string): Promise<OrderDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const order = await tx.order.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
        include: ORDER_DETAIL_INCLUDE,
      });

      if (!order) {
        throw new AppException('NOT_FOUND', 'Order not found');
      }

      return this.toDto(order as OrderWithDetails);
    });
  }

  async create(
    tenantId: string,
    storeId: string,
    userId: string,
    dto: CreateOrderDto,
  ): Promise<OrderDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      // Compute next order number using MAX + 1 (safe within the transaction)
      const result = await tx.$queryRaw<Array<{ max: bigint | null }>>`
        SELECT COALESCE(MAX(order_number), 0) as max FROM orders WHERE store_id = ${storeId}::uuid
      `;
      const orderNumber = Number(result[0]?.max ?? 0) + 1;

      const discountAmount = dto.discount_amount ?? 0;
      const taxAmount = dto.tax_amount ?? 0;
      const shippingAmount = dto.shipping_amount ?? 0;
      const itemsTotal = dto.line_items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      );
      const subtotal = itemsTotal - discountAmount;
      const total = subtotal + taxAmount + shippingAmount;

      const order = await tx.order.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          order_number: orderNumber,
          email: dto.email,
          customer_id: dto.customer_id,
          cart_id: dto.cart_id,
          currency: dto.currency,
          subtotal,
          discount_amount: discountAmount,
          tax_amount: taxAmount,
          shipping_amount: shippingAmount,
          total,
          discount_code: dto.discount_code,
          shipping_name: dto.shipping_name,
          shipping_address1: dto.shipping_address1,
          shipping_address2: dto.shipping_address2,
          shipping_city: dto.shipping_city,
          shipping_province: dto.shipping_province,
          shipping_country_code: dto.shipping_country_code,
          shipping_zip: dto.shipping_zip,
          shipping_phone: dto.shipping_phone,
          notes: dto.notes,
          tags: dto.tags ?? [],
          line_items: {
            create: dto.line_items.map((item) => ({
              tenant_id: tenantId,
              store_id: storeId,
              product_id: item.product_id,
              variant_id: item.variant_id,
              title: item.title,
              variant_title: item.variant_title,
              sku: item.sku,
              quantity: item.quantity,
              price: item.price,
              requires_shipping: item.requires_shipping ?? true,
              image_url: item.image_url,
            })),
          },
          events: {
            create: {
              tenant_id: tenantId,
              type: 'created',
              body: 'Order created',
              actor_id: userId,
            },
          },
        },
        include: ORDER_DETAIL_INCLUDE,
      });

      this.logger.log(
        { orderId: order.id, orderNumber, storeId },
        'Order created',
      );

      return this.toDto(order as OrderWithDetails);
    });
  }

  async update(
    tenantId: string,
    storeId: string,
    id: string,
    dto: UpdateOrderDto,
  ): Promise<OrderDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertOrder(tx, tenantId, storeId, id);

      const order = await tx.order.update({
        where: { id },
        data: {
          ...(dto.notes !== undefined && { notes: dto.notes }),
          ...(dto.tags !== undefined && { tags: dto.tags }),
          ...(dto.shipping_name !== undefined && { shipping_name: dto.shipping_name }),
          ...(dto.shipping_address1 !== undefined && { shipping_address1: dto.shipping_address1 }),
          ...(dto.shipping_address2 !== undefined && { shipping_address2: dto.shipping_address2 }),
          ...(dto.shipping_city !== undefined && { shipping_city: dto.shipping_city }),
          ...(dto.shipping_province !== undefined && { shipping_province: dto.shipping_province }),
          ...(dto.shipping_country_code !== undefined && {
            shipping_country_code: dto.shipping_country_code,
          }),
          ...(dto.shipping_zip !== undefined && { shipping_zip: dto.shipping_zip }),
          ...(dto.shipping_phone !== undefined && { shipping_phone: dto.shipping_phone }),
        },
        include: ORDER_DETAIL_INCLUDE,
      });

      this.logger.log({ orderId: id, patch: Object.keys(dto) }, 'Order updated');
      return this.toDto(order as OrderWithDetails);
    });
  }

  async transition(
    tenantId: string,
    storeId: string,
    id: string,
    userId: string,
    newStatus: OrderStatus,
    reason?: string,
  ): Promise<OrderDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await this.assertOrder(tx, tenantId, storeId, id);

      const allowed = TRANSITIONS[existing.status] ?? [];
      if (!allowed.includes(newStatus)) {
        throw new AppException(
          'VALIDATION_ERROR',
          `Cannot transition order from '${existing.status}' to '${newStatus}'`,
        );
      }

      const now = new Date();
      const updateData: Prisma.OrderUpdateInput = { status: newStatus };
      if (newStatus === OrderStatus.cancelled) {
        updateData.cancelled_at = now;
        updateData.cancel_reason = reason ?? null;
      }
      if (newStatus === OrderStatus.fulfilled) {
        updateData.fulfilled_at = now;
      }

      await tx.order.update({ where: { id }, data: updateData });

      const eventBody =
        `Status changed from ${existing.status} to ${newStatus}` +
        (reason ? `: ${reason}` : '');

      await tx.orderEvent.create({
        data: {
          order_id: id,
          tenant_id: tenantId,
          type: 'status_change',
          body: eventBody,
          actor_id: userId,
        },
      });

      const updated = await tx.order.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
        include: ORDER_DETAIL_INCLUDE,
      });

      this.logger.log(
        { orderId: id, from: existing.status, to: newStatus },
        'Order status transitioned',
      );

      return this.toDto(updated as OrderWithDetails);
    });
  }

  async addNote(
    tenantId: string,
    storeId: string,
    id: string,
    userId: string,
    dto: AddOrderNoteDto,
  ): Promise<OrderEventDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertOrder(tx, tenantId, storeId, id);

      const event = await tx.orderEvent.create({
        data: {
          order_id: id,
          tenant_id: tenantId,
          type: 'note',
          body: dto.body,
          actor_id: userId,
        },
      });

      this.logger.log({ orderId: id, eventId: event.id }, 'Order note added');
      return this.toEventDto(event);
    });
  }

  // ---- Private helpers ----

  private async assertStore(tx: PrismaClient, tenantId: string, storeId: string): Promise<void> {
    const store = await tx.store.findFirst({
      where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      select: { id: true },
    });
    if (!store) {
      throw new AppException('NOT_FOUND', 'Store not found');
    }
  }

  private async assertOrder(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
    id: string,
  ): Promise<{ id: string; status: OrderStatus }> {
    const order = await tx.order.findFirst({
      where: { id, tenant_id: tenantId, store_id: storeId },
      select: { id: true, status: true },
    });
    if (!order) {
      throw new AppException('NOT_FOUND', 'Order not found');
    }
    return order;
  }

  private toDto(order: OrderWithDetails): OrderDto {
    return {
      id: order.id,
      tenant_id: order.tenant_id,
      store_id: order.store_id,
      customer_id: order.customer_id,
      cart_id: order.cart_id,
      order_number: order.order_number,
      email: order.email,
      status: order.status,
      currency: order.currency,
      subtotal: order.subtotal.toString(),
      discount_amount: order.discount_amount.toString(),
      tax_amount: order.tax_amount.toString(),
      shipping_amount: order.shipping_amount.toString(),
      total: order.total.toString(),
      discount_code: order.discount_code,
      shipping_name: order.shipping_name,
      shipping_address1: order.shipping_address1,
      shipping_address2: order.shipping_address2,
      shipping_city: order.shipping_city,
      shipping_province: order.shipping_province,
      shipping_country_code: order.shipping_country_code,
      shipping_zip: order.shipping_zip,
      shipping_phone: order.shipping_phone,
      notes: order.notes,
      tags: Array.isArray(order.tags) ? (order.tags as string[]) : [],
      metadata: order.metadata as Record<string, unknown>,
      cancelled_at: order.cancelled_at?.toISOString() ?? null,
      cancel_reason: order.cancel_reason,
      fulfilled_at: order.fulfilled_at?.toISOString() ?? null,
      created_at: order.created_at.toISOString(),
      updated_at: order.updated_at.toISOString(),
      line_items: order.line_items.map((li) => this.toLineItemDto(li)),
      events: order.events.map((ev) => this.toEventDto(ev)),
      fulfillments: order.fulfillments.map((f) => this.toFulfillmentDto(f)),
      line_item_count: order.line_items.length,
    };
  }

  private toListItemDto(order: OrderWithCount): OrderListItemDto {
    return {
      id: order.id,
      tenant_id: order.tenant_id,
      store_id: order.store_id,
      customer_id: order.customer_id,
      cart_id: order.cart_id,
      order_number: order.order_number,
      email: order.email,
      status: order.status,
      currency: order.currency,
      subtotal: order.subtotal.toString(),
      discount_amount: order.discount_amount.toString(),
      tax_amount: order.tax_amount.toString(),
      shipping_amount: order.shipping_amount.toString(),
      total: order.total.toString(),
      discount_code: order.discount_code,
      cancelled_at: order.cancelled_at?.toISOString() ?? null,
      fulfilled_at: order.fulfilled_at?.toISOString() ?? null,
      created_at: order.created_at.toISOString(),
      updated_at: order.updated_at.toISOString(),
      line_item_count: order._count.line_items,
    };
  }

  private toLineItemDto(item: OrderLineItem): OrderLineItemDto {
    return {
      id: item.id,
      order_id: item.order_id,
      tenant_id: item.tenant_id,
      store_id: item.store_id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      title: item.title,
      variant_title: item.variant_title,
      sku: item.sku,
      quantity: item.quantity,
      price: item.price.toString(),
      total_discount: item.total_discount.toString(),
      fulfilled_quantity: item.fulfilled_quantity,
      requires_shipping: item.requires_shipping,
      is_gift_card: item.is_gift_card,
      image_url: item.image_url,
    };
  }

  private toEventDto(event: OrderEvent): OrderEventDto {
    return {
      id: event.id,
      order_id: event.order_id,
      tenant_id: event.tenant_id,
      type: event.type,
      body: event.body,
      actor_id: event.actor_id,
      created_at: event.created_at.toISOString(),
    };
  }

  private toFulfillmentDto(fulfillment: Fulfillment): FulfillmentDto {
    return {
      id: fulfillment.id,
      order_id: fulfillment.order_id,
      tenant_id: fulfillment.tenant_id,
      store_id: fulfillment.store_id,
      status: fulfillment.status,
      tracking_company: fulfillment.tracking_company,
      tracking_number: fulfillment.tracking_number,
      tracking_url: fulfillment.tracking_url,
      notes: fulfillment.notes,
      created_at: fulfillment.created_at.toISOString(),
      updated_at: fulfillment.updated_at.toISOString(),
    };
  }
}
