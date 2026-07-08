import { Injectable, Logger } from '@nestjs/common';
import { DiscountApplication, DiscountScope, DiscountType } from '@prisma/client';
import { PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import {
  AddDiscountCollectionsDto,
  AddDiscountProductsDto,
  CreateDiscountDto,
  ListDiscountsQueryDto,
  UpdateDiscountDto,
} from './dto/index.js';

// ---------------------------------------------------------------------------
// Output DTO interfaces
// ---------------------------------------------------------------------------

export interface DiscountProductItem {
  id: string;
  product_id: string;
  product: { id: string; title: string; handle: string } | null;
}

export interface DiscountCollectionItem {
  id: string;
  collection_id: string;
  collection: { id: string; title: string; handle: string } | null;
}

export interface DiscountDto {
  id: string;
  tenant_id: string;
  store_id: string;
  title: string;
  description: string | null;
  code: string | null;
  type: string;
  value: string;
  application: string;
  scope: string;
  min_order_amount: string | null;
  usage_limit: number | null;
  per_customer_limit: number | null;
  usage_count: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  _count?: { products: number; collections: number; usages: number };
  products?: DiscountProductItem[];
  collections?: DiscountCollectionItem[];
}

export interface DiscountResult {
  discount_id: string;
  title: string;
  code: string | null;
  amount_saved: number;
}

export interface PaginatedDiscounts {
  data: DiscountDto[];
  meta: { total: number; page: number; limit: number };
}

// ---------------------------------------------------------------------------
// Internal type for a discount with its product/collection relations included
// ---------------------------------------------------------------------------

interface DiscountWithRelations {
  id: string;
  title: string;
  code: string | null;
  type: DiscountType;
  value: { toString(): string };
  scope: DiscountScope;
  min_order_amount: { toString(): string } | null;
  usage_limit: number | null;
  per_customer_limit: number | null;
  usage_count: number;
  starts_at: Date | null;
  ends_at: Date | null;
  products: { product_id: string }[];
  collections: { collection_id: string }[];
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

@Injectable()
export class DiscountsService {
  private readonly logger = new Logger(DiscountsService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── List ──────────────────────────────────────────────────────────────────

  async list(
    tenantId: string,
    storeId: string,
    query: ListDiscountsQueryDto,
  ): Promise<PaginatedDiscounts> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const page = query.page ?? 1;
      const limit = query.limit ?? 25;
      const skip = (page - 1) * limit;

      const where = {
        store_id: storeId,
        tenant_id: tenantId,
        ...(query.application !== undefined && { application: query.application }),
        ...(query.type !== undefined && { type: query.type }),
        ...(query.is_active !== undefined && { is_active: query.is_active }),
        ...(query.search !== undefined && {
          title: { contains: query.search, mode: 'insensitive' as const },
        }),
      };

      const [total, discounts] = await Promise.all([
        tx.discountCode.count({ where }),
        tx.discountCode.findMany({
          where,
          include: {
            _count: { select: { products: true, collections: true, usages: true } },
          },
          orderBy: { created_at: 'desc' },
          skip,
          take: limit,
        }),
      ]);

      return {
        data: discounts.map((d) => this.toDto(d as unknown as Record<string, unknown>)),
        meta: { total, page, limit },
      };
    });
  }

  // ── Create ────────────────────────────────────────────────────────────────

  async create(tenantId: string, storeId: string, dto: CreateDiscountDto): Promise<DiscountDto> {
    if (dto.application === DiscountApplication.code && !dto.code) {
      throw new AppException('VALIDATION_ERROR', 'Code is required for code-based discounts', {
        field: 'code',
      });
    }
    if (dto.type === DiscountType.percentage && dto.value > 100) {
      throw new AppException(
        'VALIDATION_ERROR',
        'Percentage discount value cannot exceed 100',
        { field: 'value' },
      );
    }

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const upperCode = dto.code ? dto.code.toUpperCase() : null;

      if (upperCode) {
        const existing = await tx.discountCode.findFirst({
          where: { store_id: storeId, code: upperCode },
          select: { id: true },
        });
        if (existing) {
          throw new AppException(
            'CONFLICT',
            'A discount with this code already exists in the store',
            { field: 'code' },
          );
        }
      }

      const created = await tx.discountCode.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          title: dto.title,
          description: dto.description ?? null,
          code: upperCode,
          type: dto.type,
          value: dto.value,
          application: dto.application,
          scope: dto.scope ?? DiscountScope.order,
          min_order_amount: dto.min_order_amount ?? null,
          usage_limit: dto.usage_limit ?? null,
          per_customer_limit: dto.per_customer_limit ?? null,
          starts_at: dto.starts_at ? new Date(dto.starts_at) : null,
          ends_at: dto.ends_at ? new Date(dto.ends_at) : null,
          is_active: dto.is_active ?? true,
        },
      });

      this.logger.log({ discountId: created.id, storeId }, 'Discount created');
      return this.toDto(created as unknown as Record<string, unknown>);
    });
  }

  // ── Find one ──────────────────────────────────────────────────────────────

  async findOne(tenantId: string, storeId: string, id: string): Promise<DiscountDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const discount = await tx.discountCode.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
        include: {
          _count: { select: { products: true, collections: true, usages: true } },
          products: {
            include: {
              product: { select: { id: true, title: true, handle: true } },
            },
          },
          collections: {
            include: {
              collection: { select: { id: true, title: true, handle: true } },
            },
          },
        },
      });
      if (!discount) {
        throw new AppException('NOT_FOUND', 'Discount not found');
      }
      return this.toDto(discount as unknown as Record<string, unknown>);
    });
  }

  // ── Update ────────────────────────────────────────────────────────────────

  async update(
    tenantId: string,
    storeId: string,
    id: string,
    dto: UpdateDiscountDto,
  ): Promise<DiscountDto> {
    if (
      dto.type === DiscountType.percentage &&
      dto.value !== undefined &&
      dto.value > 100
    ) {
      throw new AppException('VALIDATION_ERROR', 'Percentage discount value cannot exceed 100', {
        field: 'value',
      });
    }

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.discountCode.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
        select: { id: true },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Discount not found');
      }

      const upperCode = dto.code !== undefined ? dto.code?.toUpperCase() ?? null : undefined;

      if (upperCode) {
        const codeTaken = await tx.discountCode.findFirst({
          where: { store_id: storeId, code: upperCode, id: { not: id } },
          select: { id: true },
        });
        if (codeTaken) {
          throw new AppException(
            'CONFLICT',
            'A discount with this code already exists in the store',
            { field: 'code' },
          );
        }
      }

      const updated = await tx.discountCode.update({
        where: { id },
        data: {
          ...(dto.title !== undefined && { title: dto.title }),
          ...(dto.description !== undefined && { description: dto.description }),
          ...(upperCode !== undefined && { code: upperCode }),
          ...(dto.type !== undefined && { type: dto.type }),
          ...(dto.value !== undefined && { value: dto.value }),
          ...(dto.application !== undefined && { application: dto.application }),
          ...(dto.scope !== undefined && { scope: dto.scope }),
          ...(dto.min_order_amount !== undefined && { min_order_amount: dto.min_order_amount }),
          ...(dto.usage_limit !== undefined && { usage_limit: dto.usage_limit }),
          ...(dto.per_customer_limit !== undefined && {
            per_customer_limit: dto.per_customer_limit,
          }),
          ...(dto.starts_at !== undefined && {
            starts_at: dto.starts_at ? new Date(dto.starts_at) : null,
          }),
          ...(dto.ends_at !== undefined && {
            ends_at: dto.ends_at ? new Date(dto.ends_at) : null,
          }),
          ...(dto.is_active !== undefined && { is_active: dto.is_active }),
        },
      });

      this.logger.log({ discountId: id }, 'Discount updated');
      return this.toDto(updated as unknown as Record<string, unknown>);
    });
  }

  // ── Remove ────────────────────────────────────────────────────────────────

  async remove(tenantId: string, storeId: string, id: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.discountCode.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
        select: { id: true },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Discount not found');
      }
      await tx.discountCode.delete({ where: { id } });
      this.logger.log({ discountId: id }, 'Discount deleted');
    });
  }

  // ── Product associations ──────────────────────────────────────────────────

  async addProducts(
    tenantId: string,
    storeId: string,
    discountId: string,
    dto: AddDiscountProductsDto,
  ): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const discount = await tx.discountCode.findFirst({
        where: { id: discountId, store_id: storeId, tenant_id: tenantId },
        select: { id: true },
      });
      if (!discount) {
        throw new AppException('NOT_FOUND', 'Discount not found');
      }
      await tx.discountProduct.createMany({
        data: dto.product_ids.map((product_id) => ({
          tenant_id: tenantId,
          discount_id: discountId,
          product_id,
        })),
        skipDuplicates: true,
      });
    });
  }

  async removeProduct(tenantId: string, discountId: string, productId: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      await tx.discountProduct.deleteMany({
        where: { discount_id: discountId, product_id: productId },
      });
    });
  }

  // ── Collection associations ───────────────────────────────────────────────

  async addCollections(
    tenantId: string,
    storeId: string,
    discountId: string,
    dto: AddDiscountCollectionsDto,
  ): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const discount = await tx.discountCode.findFirst({
        where: { id: discountId, store_id: storeId, tenant_id: tenantId },
        select: { id: true },
      });
      if (!discount) {
        throw new AppException('NOT_FOUND', 'Discount not found');
      }
      await tx.discountCollection.createMany({
        data: dto.collection_ids.map((collection_id) => ({
          tenant_id: tenantId,
          discount_id: discountId,
          collection_id,
        })),
        skipDuplicates: true,
      });
    });
  }

  async removeCollection(
    tenantId: string,
    discountId: string,
    collectionId: string,
  ): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      await tx.discountCollection.deleteMany({
        where: { discount_id: discountId, collection_id: collectionId },
      });
    });
  }

  // ── Discount validation ───────────────────────────────────────────────────

  /**
   * Validates a code-based discount and computes savings.
   * Wraps in its own tenant-scoped transaction — use for the storefront
   * validate endpoint. For checkout (where a transaction is already open),
   * use `validateCodeInTx` instead.
   */
  async validateCode(
    tenantId: string,
    storeId: string,
    code: string,
    lineItems: Array<{ variant_id: string; quantity: number; price: number }>,
    customerId?: string | null,
  ): Promise<DiscountResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      return this.validateCodeInTx(tx, tenantId, storeId, code, lineItems, customerId);
    });
  }

  /**
   * Validates a code-based discount within an existing Prisma transaction.
   * Call this from inside `withTenantContext` to avoid nested transactions.
   */
  async validateCodeInTx(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
    code: string,
    lineItems: Array<{ variant_id: string; quantity: number; price: number }>,
    customerId?: string | null,
  ): Promise<DiscountResult> {
    const upperCode = code.toUpperCase();

    const discount = await tx.discountCode.findFirst({
      where: {
        store_id: storeId,
        tenant_id: tenantId,
        code: upperCode,
        application: DiscountApplication.code,
        is_active: true,
      },
      include: {
        products: { select: { product_id: true } },
        collections: { select: { collection_id: true } },
      },
    });

    if (!discount) {
      throw new AppException('NOT_FOUND', 'Invalid or expired discount code', { field: 'code' });
    }

    return this.checkEligibilityAndCompute(
      tx,
      tenantId,
      discount as unknown as DiscountWithRelations,
      lineItems,
      customerId,
    );
  }

  /**
   * Returns all active automatic discounts for a store.
   */
  async getAutoDiscounts(tenantId: string, storeId: string): Promise<DiscountDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const now = new Date();
      const discounts = await tx.discountCode.findMany({
        where: {
          store_id: storeId,
          tenant_id: tenantId,
          application: DiscountApplication.automatic,
          is_active: true,
          OR: [{ starts_at: null }, { starts_at: { lte: now } }],
          AND: [{ OR: [{ ends_at: null }, { ends_at: { gte: now } }] }],
        },
        orderBy: { created_at: 'asc' },
      });
      return discounts.map((d) => this.toDto(d as unknown as Record<string, unknown>));
    });
  }

  // ── Usage recording ───────────────────────────────────────────────────────

  /**
   * Records a discount usage inside an existing Prisma transaction.
   * Atomically creates the usage record and increments `usage_count`.
   */
  async recordUsageInTx(
    tx: PrismaClient,
    tenantId: string,
    discountId: string,
    orderId: string,
    customerId: string | null,
    amountSaved: number,
  ): Promise<void> {
    await tx.discountUsage.create({
      data: {
        tenant_id: tenantId,
        discount_id: discountId,
        order_id: orderId,
        customer_id: customerId,
        amount_saved: amountSaved,
      },
    });
    await tx.discountCode.update({
      where: { id: discountId },
      data: { usage_count: { increment: 1 } },
    });
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private async checkEligibilityAndCompute(
    tx: PrismaClient,
    tenantId: string,
    discount: DiscountWithRelations,
    lineItems: Array<{ variant_id: string; quantity: number; price: number }>,
    customerId?: string | null,
  ): Promise<DiscountResult> {
    const now = new Date();

    if (discount.starts_at && discount.starts_at > now) {
      throw new AppException('VALIDATION_ERROR', 'Discount code is not yet active', {
        field: 'code',
      });
    }
    if (discount.ends_at && discount.ends_at < now) {
      throw new AppException('VALIDATION_ERROR', 'Discount code has expired', { field: 'code' });
    }
    if (discount.usage_limit !== null && discount.usage_count >= discount.usage_limit) {
      throw new AppException('VALIDATION_ERROR', 'Discount usage limit has been reached', {
        field: 'code',
      });
    }

    if (customerId && discount.per_customer_limit !== null) {
      const customerUses = await tx.discountUsage.count({
        where: { discount_id: discount.id, customer_id: customerId, tenant_id: tenantId },
      });
      if (customerUses >= discount.per_customer_limit) {
        throw new AppException(
          'VALIDATION_ERROR',
          'You have already used this discount the maximum number of times',
          { field: 'code' },
        );
      }
    }

    const subtotal = lineItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

    if (discount.min_order_amount !== null) {
      const minAmount = Number(discount.min_order_amount.toString());
      if (subtotal < minAmount) {
        throw new AppException(
          'VALIDATION_ERROR',
          `Minimum order amount of ${discount.min_order_amount.toString()} is required to use this discount`,
          { field: 'code' },
        );
      }
    }

    const value = Number(discount.value.toString());
    let amountSaved: number;

    switch (discount.type) {
      case DiscountType.percentage:
        amountSaved = Math.round(subtotal * (value / 100) * 100) / 100;
        break;
      case DiscountType.fixed_amount:
        amountSaved = Math.min(value, subtotal);
        break;
      case DiscountType.free_shipping:
        // Free shipping discount — savings computed during order total calculation
        amountSaved = 0;
        break;
      default:
        amountSaved = 0;
    }

    return {
      discount_id: discount.id,
      title: discount.title,
      code: discount.code,
      amount_saved: amountSaved,
    };
  }

  private toDto(d: Record<string, unknown>): DiscountDto {
    const decimal = (v: unknown) => (v as { toString(): string } | null)?.toString() ?? null;

    return {
      id: d['id'] as string,
      tenant_id: d['tenant_id'] as string,
      store_id: d['store_id'] as string,
      title: d['title'] as string,
      description: (d['description'] as string | null) ?? null,
      code: (d['code'] as string | null) ?? null,
      type: d['type'] as string,
      value: decimal(d['value']) ?? '0',
      application: d['application'] as string,
      scope: d['scope'] as string,
      min_order_amount: decimal(d['min_order_amount']),
      usage_limit: (d['usage_limit'] as number | null) ?? null,
      per_customer_limit: (d['per_customer_limit'] as number | null) ?? null,
      usage_count: d['usage_count'] as number,
      starts_at: (d['starts_at'] as Date | null)?.toISOString() ?? null,
      ends_at: (d['ends_at'] as Date | null)?.toISOString() ?? null,
      is_active: d['is_active'] as boolean,
      created_at: (d['created_at'] as Date).toISOString(),
      updated_at: (d['updated_at'] as Date).toISOString(),
      _count: d['_count'] as DiscountDto['_count'],
      products: d['products'] as DiscountDto['products'],
      collections: d['collections'] as DiscountDto['collections'],
    };
  }
}
