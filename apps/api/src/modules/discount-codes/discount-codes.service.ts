import { Injectable, Logger } from '@nestjs/common';
import { DiscountCode, DiscountType } from '@prisma/client';
import { PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { CreateDiscountCodeDto, UpdateDiscountCodeDto } from './dto/index.js';

// ---- Output DTO interfaces ----

export interface DiscountCodeDto {
  id: string;
  tenant_id: string;
  store_id: string;
  code: string;
  type: DiscountType;
  value: string;
  min_order_amount: string | null;
  usage_limit: number | null;
  usage_count: number;
  applies_to_ids: string[];
  starts_at: string;
  ends_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ValidateDiscountResult {
  discount_amount: string;
  code: DiscountCodeDto;
}

@Injectable()
export class DiscountCodesService {
  private readonly logger = new Logger(DiscountCodesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, storeId: string): Promise<DiscountCodeDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const now = new Date();
      const codes = await tx.discountCode.findMany({
        where: {
          tenant_id: tenantId,
          store_id: storeId,
          OR: [{ ends_at: null }, { ends_at: { gt: now } }],
        },
        orderBy: { created_at: 'desc' },
      });
      return codes.map((c) => this.toDto(c));
    });
  }

  async findOne(tenantId: string, storeId: string, id: string): Promise<DiscountCodeDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const code = await tx.discountCode.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
      });
      if (!code) {
        throw new AppException('NOT_FOUND', 'Discount code not found');
      }
      return this.toDto(code);
    });
  }

  async create(
    tenantId: string,
    storeId: string,
    dto: CreateDiscountCodeDto,
  ): Promise<DiscountCodeDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const upperCode = dto.code.toUpperCase();

      const existing = await tx.discountCode.findFirst({
        where: { store_id: storeId, code: upperCode },
        select: { id: true },
      });
      if (existing) {
        throw new AppException(
          'CONFLICT',
          'A discount code with this code already exists in the store',
          { field: 'code' },
        );
      }

      const created = await tx.discountCode.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          title: upperCode, // use code as title for legacy discount-codes module
          code: upperCode,
          type: dto.type,
          value: dto.value,
          min_order_amount: dto.min_order_amount ?? null,
          usage_limit: dto.usage_limit ?? null,
          applies_to_ids: dto.applies_to_ids ?? [],
          starts_at: new Date(dto.starts_at),
          ends_at: dto.ends_at ? new Date(dto.ends_at) : null,
          is_active: dto.is_active ?? true,
        },
      });

      this.logger.log({ discountCodeId: created.id, storeId }, 'Discount code created');
      return this.toDto(created);
    });
  }

  async update(
    tenantId: string,
    storeId: string,
    id: string,
    dto: UpdateDiscountCodeDto,
  ): Promise<DiscountCodeDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.discountCode.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
        select: { id: true },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Discount code not found');
      }

      const upperCode = dto.code !== undefined ? dto.code.toUpperCase() : undefined;

      if (upperCode !== undefined) {
        const codeTaken = await tx.discountCode.findFirst({
          where: { store_id: storeId, code: upperCode, id: { not: id } },
          select: { id: true },
        });
        if (codeTaken) {
          throw new AppException(
            'CONFLICT',
            'A discount code with this code already exists in the store',
            { field: 'code' },
          );
        }
      }

      const updated = await tx.discountCode.update({
        where: { id },
        data: {
          ...(upperCode !== undefined && { code: upperCode }),
          ...(dto.type !== undefined && { type: dto.type }),
          ...(dto.value !== undefined && { value: dto.value }),
          ...(dto.min_order_amount !== undefined && { min_order_amount: dto.min_order_amount }),
          ...(dto.usage_limit !== undefined && { usage_limit: dto.usage_limit }),
          ...(dto.applies_to_ids !== undefined && { applies_to_ids: dto.applies_to_ids }),
          ...(dto.starts_at !== undefined && { starts_at: new Date(dto.starts_at) }),
          ...(dto.ends_at !== undefined && { ends_at: new Date(dto.ends_at) }),
          ...(dto.is_active !== undefined && { is_active: dto.is_active }),
        },
      });

      this.logger.log({ discountCodeId: id }, 'Discount code updated');
      return this.toDto(updated);
    });
  }

  async remove(tenantId: string, storeId: string, id: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.discountCode.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
        select: { id: true },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Discount code not found');
      }
      await tx.discountCode.delete({ where: { id } });
      this.logger.log({ discountCodeId: id }, 'Discount code deleted');
    });
  }

  async validate(
    tenantId: string,
    storeId: string,
    code: string,
    orderTotal: number,
  ): Promise<ValidateDiscountResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const discountCode = await this.findAndAssertActive(tx, tenantId, storeId, code, orderTotal);
      const discountAmount = this.calcDiscountAmount(
        discountCode.type,
        Number(discountCode.value),
        orderTotal,
      );

      return {
        discount_amount: discountAmount.toFixed(2),
        code: this.toDto(discountCode),
      };
    });
  }

  // ---- Internal helper used by CartService via module export ----

  /**
   * Find and validate a discount code within an existing Prisma transaction.
   * Throws AppException if the code is not found or any constraint fails.
   */
  async findAndAssertActive(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
    code: string,
    orderTotal: number,
  ): Promise<DiscountCode> {
    const now = new Date();
    const upperCode = code.toUpperCase();

    const discountCode = await tx.discountCode.findFirst({
      where: { tenant_id: tenantId, store_id: storeId, code: upperCode },
    });

    if (!discountCode) {
      throw new AppException('NOT_FOUND', 'Discount code not found');
    }
    if (!discountCode.is_active) {
      throw new AppException('VALIDATION_ERROR', 'Discount code is not active', { field: 'code' });
    }
    if (discountCode.starts_at !== null && discountCode.starts_at > now) {
      throw new AppException('VALIDATION_ERROR', 'Discount code is not yet valid', {
        field: 'code',
      });
    }
    if (discountCode.ends_at !== null && discountCode.ends_at < now) {
      throw new AppException('VALIDATION_ERROR', 'Discount code has expired', { field: 'code' });
    }
    if (
      discountCode.usage_limit !== null &&
      discountCode.usage_count >= discountCode.usage_limit
    ) {
      throw new AppException('VALIDATION_ERROR', 'Discount code usage limit has been reached', {
        field: 'code',
      });
    }
    if (
      discountCode.min_order_amount !== null &&
      orderTotal < Number(discountCode.min_order_amount)
    ) {
      throw new AppException(
        'VALIDATION_ERROR',
        `Order total must be at least ${discountCode.min_order_amount.toString()} to use this discount`,
        { field: 'order_total' },
      );
    }

    return discountCode;
  }

  calcDiscountAmount(type: DiscountType, value: number, subtotal: number): number {
    switch (type) {
      case DiscountType.percentage:
        return (value / 100) * subtotal;
      case DiscountType.fixed_amount:
        return Math.min(value, subtotal);
      case DiscountType.free_shipping:
        // Free-shipping discounts apply to shipping; discount_amount reflects 0 here
        // until shipping rates are calculated in a later phase.
        return 0;
      default:
        return 0;
    }
  }

  toDto(code: DiscountCode): DiscountCodeDto {
    return {
      id: code.id,
      tenant_id: code.tenant_id,
      store_id: code.store_id,
      code: code.code ?? '',
      type: code.type,
      value: code.value.toString(),
      min_order_amount: code.min_order_amount?.toString() ?? null,
      usage_limit: code.usage_limit,
      usage_count: code.usage_count,
      applies_to_ids: Array.isArray(code.applies_to_ids)
        ? (code.applies_to_ids as string[])
        : [],
      starts_at: code.starts_at?.toISOString() ?? new Date().toISOString(),
      ends_at: code.ends_at?.toISOString() ?? null,
      is_active: code.is_active,
      created_at: code.created_at.toISOString(),
      updated_at: code.updated_at.toISOString(),
    };
  }
}
