import { Injectable, Logger } from '@nestjs/common';
import { Location, LocationType, Prisma } from '@prisma/client';
import { PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { CreateLocationDto, UpdateLocationDto } from './dto/index.js';

// ---- Output DTO interfaces ----

export interface LocationDto {
  id: string;
  tenant_id: string;
  store_id: string;
  name: string;
  type: LocationType;
  address1: string | null;
  city: string | null;
  country_code: string | null;
  is_active: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface LocationInventoryItemDto {
  variant_id: string;
  quantity_on_hand: number;
}

// Internal raw query result shape
interface RawInventoryRow {
  variant_id: string;
  quantity_on_hand: number;
}

@Injectable()
export class LocationsService {
  private readonly logger = new Logger(LocationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, storeId: string): Promise<LocationDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStoreExists(tx, tenantId, storeId);

      const locations = await tx.location.findMany({
        where: { tenant_id: tenantId, store_id: storeId },
        orderBy: [{ is_default: 'desc' }, { name: 'asc' }],
      });

      return locations.map((l) => this.toDto(l));
    });
  }

  async findOne(tenantId: string, storeId: string, id: string): Promise<LocationDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const location = await tx.location.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
      });

      if (!location) {
        throw new AppException('NOT_FOUND', 'Location not found');
      }

      return this.toDto(location);
    });
  }

  async create(tenantId: string, storeId: string, dto: CreateLocationDto): Promise<LocationDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStoreExists(tx, tenantId, storeId);

      // First location is automatically set as default
      const existingCount = await tx.location.count({
        where: { tenant_id: tenantId, store_id: storeId },
      });
      const isDefault = dto.is_default === true || existingCount === 0;

      // Unset any existing default in the same transaction before setting the new one
      if (isDefault) {
        await tx.location.updateMany({
          where: { tenant_id: tenantId, store_id: storeId, is_default: true },
          data: { is_default: false },
        });
      }

      const location = await tx.location.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          name: dto.name,
          type: dto.type ?? LocationType.warehouse,
          address1: dto.address1,
          city: dto.city,
          country_code: dto.country_code,
          is_active: true,
          is_default: isDefault,
        },
      });

      this.logger.log({ locationId: location.id, storeId }, 'Location created');
      return this.toDto(location);
    });
  }

  async update(
    tenantId: string,
    storeId: string,
    id: string,
    dto: UpdateLocationDto,
  ): Promise<LocationDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.location.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
        select: { id: true, is_default: true },
      });

      if (!existing) {
        throw new AppException('NOT_FOUND', 'Location not found');
      }

      // If promoting to default, unset all others in the same transaction
      if (dto.is_default === true && !existing.is_default) {
        await tx.location.updateMany({
          where: { tenant_id: tenantId, store_id: storeId, is_default: true },
          data: { is_default: false },
        });
      }

      const location = await tx.location.update({
        where: { id },
        data: {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.type !== undefined && { type: dto.type }),
          ...(dto.address1 !== undefined && { address1: dto.address1 }),
          ...(dto.city !== undefined && { city: dto.city }),
          ...(dto.country_code !== undefined && { country_code: dto.country_code }),
          ...(dto.is_default !== undefined && { is_default: dto.is_default }),
        },
      });

      this.logger.log({ locationId: id, patch: Object.keys(dto) }, 'Location updated');
      return this.toDto(location);
    });
  }

  async remove(tenantId: string, storeId: string, id: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const location = await tx.location.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
        select: { id: true, is_default: true },
      });

      if (!location) {
        throw new AppException('NOT_FOUND', 'Location not found');
      }

      if (location.is_default) {
        throw new AppException(
          'VALIDATION_ERROR',
          'Cannot delete the default location. Assign another location as default first.',
        );
      }

      const totalCount = await tx.location.count({
        where: { tenant_id: tenantId, store_id: storeId },
      });

      if (totalCount === 1) {
        throw new AppException(
          'VALIDATION_ERROR',
          'Cannot delete the only location for this store.',
        );
      }

      await tx.location.delete({ where: { id } });
      this.logger.log({ locationId: id }, 'Location deleted');
    });
  }

  async getInventoryByLocation(
    tenantId: string,
    storeId: string,
    locationId: string,
  ): Promise<LocationInventoryItemDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const location = await tx.location.findFirst({
        where: { id: locationId, tenant_id: tenantId, store_id: storeId },
        select: { id: true },
      });

      if (!location) {
        throw new AppException('NOT_FOUND', 'Location not found');
      }

      const rows = await tx.$queryRaw<RawInventoryRow[]>(
        Prisma.sql`
          WITH ranked AS (
            SELECT
              variant_id,
              quantity_after,
              ROW_NUMBER() OVER (PARTITION BY variant_id ORDER BY created_at DESC) AS rn
            FROM inventory_movements
            WHERE location_id = ${locationId}::uuid
              AND tenant_id   = ${tenantId}::uuid
              AND store_id    = ${storeId}::uuid
          )
          SELECT
            variant_id::text  AS variant_id,
            quantity_after    AS quantity_on_hand
          FROM ranked
          WHERE rn = 1
            AND quantity_after > 0
        `,
      );

      return rows.map((r) => ({
        variant_id: r.variant_id,
        quantity_on_hand: Number(r.quantity_on_hand),
      }));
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

  private toDto(l: Location): LocationDto {
    return {
      id: l.id,
      tenant_id: l.tenant_id,
      store_id: l.store_id,
      name: l.name,
      type: l.type,
      address1: l.address1,
      city: l.city,
      country_code: l.country_code,
      is_active: l.is_active,
      is_default: l.is_default,
      created_at: l.created_at.toISOString(),
      updated_at: l.updated_at.toISOString(),
    };
  }
}
