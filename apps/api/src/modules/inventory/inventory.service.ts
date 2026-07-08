import { Injectable, Logger } from '@nestjs/common';
import { InventoryMovement, InventoryMovementType, Prisma } from '@prisma/client';
import { PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { AdjustInventoryDto, ListMovementsQueryDto } from './dto/index.js';

// ---- Output DTO interfaces ----

export interface VariantStockItemDto {
  location_id: string;
  location_name: string;
  quantity_on_hand: number;
}

export interface InventoryMovementDto {
  id: string;
  tenant_id: string;
  store_id: string;
  variant_id: string;
  location_id: string;
  type: InventoryMovementType;
  quantity: number;
  quantity_after: number;
  reference_id: string | null;
  reference_type: string | null;
  reason: string | null;
  actor_id: string | null;
  created_at: string;
}

export interface MovementsListResult {
  data: InventoryMovementDto[];
  meta: { total: number; page: number; limit: number };
}

// Internal raw query result shapes
interface RawStockRow {
  location_id: string;
  location_name: string;
  quantity_on_hand: number;
}

interface RawLatestMovementRow {
  quantity_after: number;
}

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Returns the current quantity on hand per location for a given variant,
   * derived from the most recent inventory movement at each location.
   */
  async getVariantStock(
    tenantId: string,
    storeId: string,
    variantId: string,
  ): Promise<VariantStockItemDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const rows = await tx.$queryRaw<RawStockRow[]>(
        Prisma.sql`
          WITH ranked AS (
            SELECT
              im.location_id,
              l.name        AS location_name,
              im.quantity_after,
              ROW_NUMBER() OVER (PARTITION BY im.location_id ORDER BY im.created_at DESC) AS rn
            FROM inventory_movements im
            JOIN locations l ON l.id = im.location_id
            WHERE im.variant_id = ${variantId}::uuid
              AND im.tenant_id  = ${tenantId}::uuid
              AND im.store_id   = ${storeId}::uuid
          )
          SELECT
            location_id::text AS location_id,
            location_name,
            quantity_after    AS quantity_on_hand
          FROM ranked
          WHERE rn = 1
        `,
      );

      return rows.map((r) => ({
        location_id: r.location_id,
        location_name: r.location_name,
        quantity_on_hand: Number(r.quantity_on_hand),
      }));
    });
  }

  /**
   * Records an adjustment movement and updates the variant's aggregate inventory_quantity.
   */
  async adjust(
    tenantId: string,
    storeId: string,
    userId: string,
    dto: AdjustInventoryDto,
  ): Promise<InventoryMovementDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStoreExists(tx, tenantId, storeId);

      // Verify location ownership
      const location = await tx.location.findFirst({
        where: { id: dto.location_id, tenant_id: tenantId, store_id: storeId },
        select: { id: true },
      });
      if (!location) {
        throw new AppException('NOT_FOUND', 'Location not found');
      }

      // Verify variant ownership
      const variant = await tx.productVariant.findFirst({
        where: { id: dto.variant_id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        select: { id: true },
      });
      if (!variant) {
        throw new AppException('NOT_FOUND', 'Product variant not found');
      }

      // Determine the current running balance for this variant at this location
      const latestRows = await tx.$queryRaw<RawLatestMovementRow[]>(
        Prisma.sql`
          SELECT quantity_after
          FROM inventory_movements
          WHERE variant_id  = ${dto.variant_id}::uuid
            AND location_id = ${dto.location_id}::uuid
            AND tenant_id   = ${tenantId}::uuid
          ORDER BY created_at DESC
          LIMIT 1
        `,
      );

      const currentQty = latestRows.length > 0 ? Number(latestRows[0]!.quantity_after) : 0;
      const newQty = currentQty + dto.quantity;

      // Record the movement
      const movement = await tx.inventoryMovement.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          variant_id: dto.variant_id,
          location_id: dto.location_id,
          type: InventoryMovementType.adjustment,
          quantity: dto.quantity,
          quantity_after: newQty,
          reason: dto.reason,
          actor_id: userId,
        },
      });

      // Update the aggregate inventory_quantity on the variant by summing latest quantity_after
      // per location across all locations where this variant has movements.
      await tx.$executeRaw(
        Prisma.sql`
          UPDATE product_variants
          SET inventory_quantity = (
            SELECT COALESCE(SUM(latest.quantity_after), 0)
            FROM (
              SELECT DISTINCT ON (location_id)
                quantity_after
              FROM inventory_movements
              WHERE variant_id = ${dto.variant_id}::uuid
                AND tenant_id  = ${tenantId}::uuid
              ORDER BY location_id, created_at DESC
            ) AS latest
          )
          WHERE id        = ${dto.variant_id}::uuid
            AND tenant_id = ${tenantId}::uuid
        `,
      );

      this.logger.log(
        {
          movementId: movement.id,
          variantId: dto.variant_id,
          locationId: dto.location_id,
          quantity: dto.quantity,
          quantityAfter: newQty,
        },
        'Inventory adjusted',
      );

      return this.toMovementDto(movement);
    });
  }

  /**
   * Paginated list of inventory movements for a store, with optional filters.
   */
  async listMovements(
    tenantId: string,
    storeId: string,
    query: ListMovementsQueryDto,
  ): Promise<MovementsListResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const page = query.page ?? 1;
      const limit = query.limit ?? 25;
      const skip = (page - 1) * limit;

      const where: Prisma.InventoryMovementWhereInput = {
        tenant_id: tenantId,
        store_id: storeId,
        ...(query.variant_id !== undefined && { variant_id: query.variant_id }),
        ...(query.location_id !== undefined && { location_id: query.location_id }),
        ...(query.type !== undefined && { type: query.type }),
      };

      const [total, movements] = await Promise.all([
        tx.inventoryMovement.count({ where }),
        tx.inventoryMovement.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip,
          take: limit,
        }),
      ]);

      return {
        data: movements.map((m) => this.toMovementDto(m)),
        meta: { total, page, limit },
      };
    });
  }

  // ---- Private helpers ----

  private async assertStoreExists(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
  ): Promise<void> {
    const store = await tx.store.findFirst({
      where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      select: { id: true },
    });
    if (!store) {
      throw new AppException('NOT_FOUND', 'Store not found');
    }
  }

  private toMovementDto(m: InventoryMovement): InventoryMovementDto {
    return {
      id: m.id,
      tenant_id: m.tenant_id,
      store_id: m.store_id,
      variant_id: m.variant_id,
      location_id: m.location_id,
      type: m.type,
      quantity: m.quantity,
      quantity_after: m.quantity_after,
      reference_id: m.reference_id,
      reference_type: m.reference_type,
      reason: m.reason,
      actor_id: m.actor_id,
      created_at: m.created_at.toISOString(),
    };
  }
}
