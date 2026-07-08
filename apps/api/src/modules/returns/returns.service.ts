import { Injectable, Logger } from '@nestjs/common';
import {
  OrderStatus,
  PrismaClient,
  Return,
  ReturnItem,
  ReturnStatus,
} from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { CreateReturnDto, UpdateReturnDto } from './dto/index.js';

// ---- Output DTO interfaces ----

export interface ReturnItemOutputDto {
  id: string;
  return_id: string;
  line_item_id: string;
  tenant_id: string;
  quantity: number;
  reason: string | null;
}

export interface ReturnOutputDto {
  id: string;
  order_id: string;
  tenant_id: string;
  store_id: string;
  status: ReturnStatus;
  reason: string;
  notes: string | null;
  refund_amount: string | null;
  restock: boolean;
  created_at: string;
  updated_at: string;
  items: ReturnItemOutputDto[];
}

// ---- Internal Prisma payload shape ----

type ReturnWithItems = Return & { items: ReturnItem[] };

// ---- Mapper helpers ----

function toItemDto(item: ReturnItem): ReturnItemOutputDto {
  return {
    id: item.id,
    return_id: item.return_id,
    line_item_id: item.line_item_id,
    tenant_id: item.tenant_id,
    quantity: item.quantity,
    reason: item.reason,
  };
}

function toDto(r: ReturnWithItems): ReturnOutputDto {
  return {
    id: r.id,
    order_id: r.order_id,
    tenant_id: r.tenant_id,
    store_id: r.store_id,
    status: r.status,
    reason: r.reason,
    notes: r.notes,
    refund_amount: r.refund_amount?.toString() ?? null,
    restock: r.restock,
    created_at: r.created_at.toISOString(),
    updated_at: r.updated_at.toISOString(),
    items: r.items.map(toItemDto),
  };
}

// ---- Order statuses that allow returns ----

const RETURNABLE_STATUSES: OrderStatus[] = [
  OrderStatus.delivered,
  OrderStatus.fulfilled,
];

@Injectable()
export class ReturnsService {
  private readonly logger = new Logger(ReturnsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async listByOrder(
    tenantId: string,
    orderId: string,
  ): Promise<ReturnOutputDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertOrderBelongsToTenant(tx, tenantId, orderId);

      const returns = await tx.return.findMany({
        where: { order_id: orderId, tenant_id: tenantId },
        include: { items: true },
        orderBy: { created_at: 'asc' },
      });

      return (returns as ReturnWithItems[]).map(toDto);
    });
  }

  async create(
    tenantId: string,
    storeId: string,
    orderId: string,
    dto: CreateReturnDto,
  ): Promise<ReturnOutputDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, tenant_id: tenantId, store_id: storeId },
        select: { id: true, status: true },
      });

      if (!order) {
        throw new AppException('NOT_FOUND', 'Order not found');
      }

      if (!RETURNABLE_STATUSES.includes(order.status)) {
        throw new AppException(
          'UNPROCESSABLE',
          `Cannot create a return for an order with status '${order.status}'. Order must be fulfilled or delivered.`,
        );
      }

      const returnRecord = await tx.return.create({
        data: {
          order_id: orderId,
          tenant_id: tenantId,
          store_id: storeId,
          reason: dto.reason,
          notes: dto.notes,
          restock: dto.restock ?? true,
          items: {
            create: dto.items.map((item) => ({
              line_item_id: item.line_item_id,
              tenant_id: tenantId,
              quantity: item.quantity,
              reason: item.reason,
            })),
          },
        },
        include: { items: true },
      });

      this.logger.log({ returnId: returnRecord.id, orderId }, 'Return created');
      return toDto(returnRecord as ReturnWithItems);
    });
  }

  async update(
    tenantId: string,
    returnId: string,
    dto: UpdateReturnDto,
  ): Promise<ReturnOutputDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.return.findFirst({
        where: { id: returnId, tenant_id: tenantId },
        select: { id: true, order_id: true },
      });

      if (!existing) {
        throw new AppException('NOT_FOUND', 'Return not found');
      }

      const returnRecord = await tx.return.update({
        where: { id: returnId },
        data: {
          ...(dto.status !== undefined && { status: dto.status }),
          ...(dto.refund_amount !== undefined && { refund_amount: dto.refund_amount }),
          ...(dto.notes !== undefined && { notes: dto.notes }),
        },
        include: { items: true },
      });

      // When a return is marked refunded, update the order status accordingly
      if (dto.status === ReturnStatus.refunded) {
        await tx.order.update({
          where: { id: existing.order_id },
          data: { status: OrderStatus.refunded },
        });
        this.logger.log({ orderId: existing.order_id }, 'Order marked as refunded');
      }

      this.logger.log({ returnId, patch: Object.keys(dto) }, 'Return updated');
      return toDto(returnRecord as ReturnWithItems);
    });
  }

  async approve(tenantId: string, returnId: string): Promise<ReturnOutputDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.return.findFirst({
        where: { id: returnId, tenant_id: tenantId },
        select: { id: true, status: true },
      });

      if (!existing) {
        throw new AppException('NOT_FOUND', 'Return not found');
      }

      if (existing.status !== ReturnStatus.requested) {
        throw new AppException(
          'UNPROCESSABLE',
          `Return cannot be approved from status '${existing.status}'`,
        );
      }

      const returnRecord = await tx.return.update({
        where: { id: returnId },
        data: { status: ReturnStatus.approved },
        include: { items: true },
      });

      this.logger.log({ returnId }, 'Return approved');
      return toDto(returnRecord as ReturnWithItems);
    });
  }

  async reject(tenantId: string, returnId: string): Promise<ReturnOutputDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.return.findFirst({
        where: { id: returnId, tenant_id: tenantId },
        select: { id: true, status: true },
      });

      if (!existing) {
        throw new AppException('NOT_FOUND', 'Return not found');
      }

      if (existing.status !== ReturnStatus.requested) {
        throw new AppException(
          'UNPROCESSABLE',
          `Return cannot be rejected from status '${existing.status}'`,
        );
      }

      const returnRecord = await tx.return.update({
        where: { id: returnId },
        data: { status: ReturnStatus.rejected },
        include: { items: true },
      });

      this.logger.log({ returnId }, 'Return rejected');
      return toDto(returnRecord as ReturnWithItems);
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
