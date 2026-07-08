import { Injectable, Logger } from '@nestjs/common';
import {
  Fulfillment,
  FulfillmentItem,
  FulfillmentStatus,
  OrderStatus,
  PrismaClient,
} from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { CreateFulfillmentDto, MarkShippedDto, UpdateFulfillmentDto } from './dto/index.js';

// ---- Output DTO interfaces ----

export interface FulfillmentItemOutputDto {
  id: string;
  fulfillment_id: string;
  line_item_id: string;
  tenant_id: string;
  quantity: number;
}

export interface FulfillmentOutputDto {
  id: string;
  order_id: string;
  tenant_id: string;
  store_id: string;
  location_id: string | null;
  status: FulfillmentStatus;
  tracking_company: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  notes: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  estimated_delivery_date: string | null;
  created_at: string;
  updated_at: string;
  items: FulfillmentItemOutputDto[];
}

// ---- Internal Prisma payload shape ----

type FulfillmentWithItems = Fulfillment & { items: FulfillmentItem[] };

// ---- Mapper helpers ----

function toItemDto(item: FulfillmentItem): FulfillmentItemOutputDto {
  return {
    id: item.id,
    fulfillment_id: item.fulfillment_id,
    line_item_id: item.line_item_id,
    tenant_id: item.tenant_id,
    quantity: item.quantity,
  };
}

function toDto(f: FulfillmentWithItems): FulfillmentOutputDto {
  return {
    id: f.id,
    order_id: f.order_id,
    tenant_id: f.tenant_id,
    store_id: f.store_id,
    location_id: f.location_id,
    status: f.status,
    tracking_company: f.tracking_company,
    tracking_number: f.tracking_number,
    tracking_url: f.tracking_url,
    notes: f.notes,
    shipped_at: f.shipped_at?.toISOString() ?? null,
    delivered_at: f.delivered_at?.toISOString() ?? null,
    estimated_delivery_date: f.estimated_delivery_date?.toISOString() ?? null,
    created_at: f.created_at.toISOString(),
    updated_at: f.updated_at.toISOString(),
    items: f.items.map(toItemDto),
  };
}

@Injectable()
export class FulfillmentsService {
  private readonly logger = new Logger(FulfillmentsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async listByOrder(
    tenantId: string,
    orderId: string,
  ): Promise<FulfillmentOutputDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertOrderBelongsToTenant(tx, tenantId, orderId);

      const fulfillments = await tx.fulfillment.findMany({
        where: { order_id: orderId, tenant_id: tenantId },
        include: { items: true },
        orderBy: { created_at: 'asc' },
      });

      return (fulfillments as FulfillmentWithItems[]).map(toDto);
    });
  }

  async create(
    tenantId: string,
    storeId: string,
    orderId: string,
    dto: CreateFulfillmentDto,
  ): Promise<FulfillmentOutputDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, tenant_id: tenantId, store_id: storeId },
        select: { id: true, status: true },
      });

      if (!order) {
        throw new AppException('NOT_FOUND', 'Order not found');
      }

      if (order.status === OrderStatus.cancelled) {
        throw new AppException('UNPROCESSABLE', 'Cannot fulfill a cancelled order');
      }

      const fulfillment = await tx.fulfillment.create({
        data: {
          order_id: orderId,
          tenant_id: tenantId,
          store_id: storeId,
          location_id: dto.location_id,
          tracking_company: dto.tracking_company,
          tracking_number: dto.tracking_number,
          tracking_url: dto.tracking_url,
          notes: dto.notes,
          items: {
            create: dto.items.map((item) => ({
              line_item_id: item.line_item_id,
              tenant_id: tenantId,
              quantity: item.quantity,
            })),
          },
        },
        include: { items: true },
      });

      // Increment fulfilled_quantity on each line item
      for (const item of dto.items) {
        await tx.orderLineItem.update({
          where: { id: item.line_item_id },
          data: { fulfilled_quantity: { increment: item.quantity } },
        });
      }

      // Check if all line items are fully fulfilled → mark order as fulfilled
      const lineItems = await tx.orderLineItem.findMany({
        where: { order_id: orderId },
        select: { quantity: true, fulfilled_quantity: true },
      });

      const allFulfilled = lineItems.length > 0 &&
        lineItems.every((li) => li.fulfilled_quantity >= li.quantity);

      if (allFulfilled) {
        await tx.order.update({
          where: { id: orderId },
          data: { status: OrderStatus.fulfilled, fulfilled_at: new Date() },
        });
        this.logger.log({ orderId }, 'Order marked as fulfilled');
      }

      this.logger.log({ fulfillmentId: fulfillment.id, orderId }, 'Fulfillment created');
      return toDto(fulfillment as FulfillmentWithItems);
    });
  }

  async update(
    tenantId: string,
    fulfillmentId: string,
    dto: UpdateFulfillmentDto,
  ): Promise<FulfillmentOutputDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.fulfillment.findFirst({
        where: { id: fulfillmentId, tenant_id: tenantId },
        select: { id: true },
      });

      if (!existing) {
        throw new AppException('NOT_FOUND', 'Fulfillment not found');
      }

      const fulfillment = await tx.fulfillment.update({
        where: { id: fulfillmentId },
        data: {
          ...(dto.status !== undefined && { status: dto.status }),
          ...(dto.tracking_company !== undefined && { tracking_company: dto.tracking_company }),
          ...(dto.tracking_number !== undefined && { tracking_number: dto.tracking_number }),
          ...(dto.tracking_url !== undefined && { tracking_url: dto.tracking_url }),
          ...(dto.notes !== undefined && { notes: dto.notes }),
        },
        include: { items: true },
      });

      this.logger.log({ fulfillmentId, patch: Object.keys(dto) }, 'Fulfillment updated');
      return toDto(fulfillment as FulfillmentWithItems);
    });
  }

  async cancel(
    tenantId: string,
    fulfillmentId: string,
  ): Promise<FulfillmentOutputDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.fulfillment.findFirst({
        where: { id: fulfillmentId, tenant_id: tenantId },
        include: { items: true },
      });

      if (!existing) {
        throw new AppException('NOT_FOUND', 'Fulfillment not found');
      }

      if (existing.status === FulfillmentStatus.cancelled) {
        throw new AppException('UNPROCESSABLE', 'Fulfillment is already cancelled');
      }

      const fulfillment = await tx.fulfillment.update({
        where: { id: fulfillmentId },
        data: { status: FulfillmentStatus.cancelled },
        include: { items: true },
      });

      // Reverse fulfilled_quantity on each line item (floor at 0)
      for (const item of (existing as FulfillmentWithItems).items) {
        const lineItem = await tx.orderLineItem.findUnique({
          where: { id: item.line_item_id },
          select: { fulfilled_quantity: true },
        });
        if (lineItem) {
          const newQty = Math.max(0, lineItem.fulfilled_quantity - item.quantity);
          await tx.orderLineItem.update({
            where: { id: item.line_item_id },
            data: { fulfilled_quantity: newQty },
          });
        }
      }

      this.logger.log({ fulfillmentId }, 'Fulfillment cancelled');
      return toDto(fulfillment as FulfillmentWithItems);
    });
  }

  async markShipped(
    tenantId: string,
    fulfillmentId: string,
    dto: MarkShippedDto,
  ): Promise<FulfillmentOutputDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.fulfillment.findFirst({
        where: { id: fulfillmentId, tenant_id: tenantId },
        include: { items: true },
      });

      if (!existing) {
        throw new AppException('NOT_FOUND', 'Fulfillment not found');
      }

      if (
        existing.status === FulfillmentStatus.shipped ||
        existing.status === FulfillmentStatus.delivered ||
        existing.status === FulfillmentStatus.cancelled
      ) {
        throw new AppException(
          'UNPROCESSABLE',
          `Cannot mark as shipped: current status is ${existing.status}`,
        );
      }

      const estimatedDelivery = dto.estimated_delivery_date
        ? new Date(dto.estimated_delivery_date)
        : undefined;

      const fulfillment = await tx.fulfillment.update({
        where: { id: fulfillmentId },
        data: {
          status: FulfillmentStatus.shipped,
          shipped_at: new Date(),
          ...(dto.tracking_company !== undefined && { tracking_company: dto.tracking_company }),
          ...(dto.tracking_number !== undefined && { tracking_number: dto.tracking_number }),
          ...(dto.tracking_url !== undefined && { tracking_url: dto.tracking_url }),
          ...(estimatedDelivery !== undefined && { estimated_delivery_date: estimatedDelivery }),
        },
        include: { items: true },
      });

      await tx.order.update({
        where: { id: existing.order_id },
        data: { status: OrderStatus.shipped },
      });

      this.logger.log({ fulfillmentId, orderId: existing.order_id }, 'Fulfillment marked shipped');
      return toDto(fulfillment as FulfillmentWithItems);
    });
  }

  async markDelivered(
    tenantId: string,
    fulfillmentId: string,
  ): Promise<FulfillmentOutputDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.fulfillment.findFirst({
        where: { id: fulfillmentId, tenant_id: tenantId },
        include: { items: true },
      });

      if (!existing) {
        throw new AppException('NOT_FOUND', 'Fulfillment not found');
      }

      if (
        existing.status === FulfillmentStatus.delivered ||
        existing.status === FulfillmentStatus.cancelled
      ) {
        throw new AppException(
          'UNPROCESSABLE',
          `Cannot mark as delivered: current status is ${existing.status}`,
        );
      }

      const fulfillment = await tx.fulfillment.update({
        where: { id: fulfillmentId },
        data: {
          status: FulfillmentStatus.delivered,
          delivered_at: new Date(),
        },
        include: { items: true },
      });

      await tx.order.update({
        where: { id: existing.order_id },
        data: { status: OrderStatus.delivered },
      });

      this.logger.log({ fulfillmentId, orderId: existing.order_id }, 'Fulfillment marked delivered');
      return toDto(fulfillment as FulfillmentWithItems);
    });
  }

  // ---- Private helpers ----

  private async assertOrderBelongsToTenant(
    tx: PrismaClient,
    tenantId: string,
    orderId: string,
  ): Promise<void> {
    const order = await tx.order.findFirst({
      where: { id: orderId, tenant_id: tenantId },
      select: { id: true },
    });
    if (!order) {
      throw new AppException('NOT_FOUND', 'Order not found');
    }
  }
}
