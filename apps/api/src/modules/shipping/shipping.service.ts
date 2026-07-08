import { Injectable, Logger } from '@nestjs/common';
import { ShippingRate, ShippingZone } from '@prisma/client';
import { PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import {
  CalculateShippingDto,
  CreateShippingRateDto,
  CreateShippingZoneDto,
  UpdateShippingRateDto,
  UpdateShippingZoneDto,
} from './dto/index.js';

// ---- Output DTO interfaces ----

export interface ShippingZoneDto {
  id: string;
  tenant_id: string;
  store_id: string;
  name: string;
  countries: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ShippingRateDto {
  id: string;
  zone_id: string;
  tenant_id: string;
  name: string;
  carrier: string;
  price: string;
  min_weight: string | null;
  max_weight: string | null;
  min_order_amount: string | null;
  estimated_days: number | null;
  is_active: boolean;
  created_at: string;
}

export interface CalculatedRateDto {
  id: string;
  name: string;
  carrier: string;
  price: string;
  estimated_days: number | null;
}

export interface CalculateShippingResult {
  rates: CalculatedRateDto[];
}

// ---- Zone with rates (for calculate query) ----

type ZoneWithRates = ShippingZone & { rates: ShippingRate[] };

@Injectable()
export class ShippingService {
  private readonly logger = new Logger(ShippingService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ---- Shipping Zone methods ----

  async listZones(tenantId: string, storeId: string): Promise<ShippingZoneDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      const zones = await tx.shippingZone.findMany({
        where: { tenant_id: tenantId, store_id: storeId },
        orderBy: { created_at: 'asc' },
      });

      return zones.map((z) => this.toZoneDto(z));
    });
  }

  async createZone(
    tenantId: string,
    storeId: string,
    dto: CreateShippingZoneDto,
  ): Promise<ShippingZoneDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      const zone = await tx.shippingZone.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          name: dto.name,
          countries: dto.countries,
          is_active: dto.is_active ?? true,
        },
      });

      this.logger.log({ zoneId: zone.id, storeId }, 'Shipping zone created');
      return this.toZoneDto(zone);
    });
  }

  async updateZone(
    tenantId: string,
    storeId: string,
    zoneId: string,
    dto: UpdateShippingZoneDto,
  ): Promise<ShippingZoneDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertZone(tx, tenantId, storeId, zoneId);

      const zone = await tx.shippingZone.update({
        where: { id: zoneId },
        data: {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.countries !== undefined && { countries: dto.countries }),
          ...(dto.is_active !== undefined && { is_active: dto.is_active }),
        },
      });

      this.logger.log({ zoneId, patch: Object.keys(dto) }, 'Shipping zone updated');
      return this.toZoneDto(zone);
    });
  }

  async deleteZone(tenantId: string, storeId: string, zoneId: string): Promise<void> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertZone(tx, tenantId, storeId, zoneId);

      // Cascade delete of rates is handled by the DB FK (onDelete: Cascade)
      await tx.shippingZone.delete({ where: { id: zoneId } });

      this.logger.log({ zoneId, storeId }, 'Shipping zone deleted');
    });
  }

  // ---- Shipping Rate methods ----

  async listRates(
    tenantId: string,
    storeId: string,
    zoneId: string,
  ): Promise<ShippingRateDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertZone(tx, tenantId, storeId, zoneId);

      const rates = await tx.shippingRate.findMany({
        where: { zone_id: zoneId, tenant_id: tenantId },
        orderBy: { created_at: 'asc' },
      });

      return rates.map((r) => this.toRateDto(r));
    });
  }

  async createRate(
    tenantId: string,
    storeId: string,
    zoneId: string,
    dto: CreateShippingRateDto,
  ): Promise<ShippingRateDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertZone(tx, tenantId, storeId, zoneId);

      const rate = await tx.shippingRate.create({
        data: {
          zone_id: zoneId,
          tenant_id: tenantId,
          name: dto.name,
          carrier: dto.carrier ?? 'custom',
          price: dto.price,
          min_weight: dto.min_weight ?? null,
          max_weight: dto.max_weight ?? null,
          min_order_amount: dto.min_order_amount ?? null,
          estimated_days: dto.estimated_days ?? null,
          is_active: dto.is_active ?? true,
        },
      });

      this.logger.log({ rateId: rate.id, zoneId }, 'Shipping rate created');
      return this.toRateDto(rate);
    });
  }

  async updateRate(
    tenantId: string,
    storeId: string,
    zoneId: string,
    rateId: string,
    dto: UpdateShippingRateDto,
  ): Promise<ShippingRateDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertZone(tx, tenantId, storeId, zoneId);
      await this.assertRate(tx, tenantId, zoneId, rateId);

      const rate = await tx.shippingRate.update({
        where: { id: rateId },
        data: {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.carrier !== undefined && { carrier: dto.carrier }),
          ...(dto.price !== undefined && { price: dto.price }),
          ...(dto.min_weight !== undefined && { min_weight: dto.min_weight }),
          ...(dto.max_weight !== undefined && { max_weight: dto.max_weight }),
          ...(dto.min_order_amount !== undefined && { min_order_amount: dto.min_order_amount }),
          ...(dto.estimated_days !== undefined && { estimated_days: dto.estimated_days }),
          ...(dto.is_active !== undefined && { is_active: dto.is_active }),
        },
      });

      this.logger.log({ rateId, zoneId, patch: Object.keys(dto) }, 'Shipping rate updated');
      return this.toRateDto(rate);
    });
  }

  async deleteRate(
    tenantId: string,
    storeId: string,
    zoneId: string,
    rateId: string,
  ): Promise<void> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertZone(tx, tenantId, storeId, zoneId);
      await this.assertRate(tx, tenantId, zoneId, rateId);

      await tx.shippingRate.delete({ where: { id: rateId } });

      this.logger.log({ rateId, zoneId }, 'Shipping rate deleted');
    });
  }

  // ---- Rate Calculation ----

  async calculate(
    tenantId: string,
    storeId: string,
    dto: CalculateShippingDto,
  ): Promise<CalculateShippingResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      // Fetch all active zones for this store with their active rates
      const zones = await tx.shippingZone.findMany({
        where: { tenant_id: tenantId, store_id: storeId, is_active: true },
        include: {
          rates: {
            where: { is_active: true },
          },
        },
      });

      // Filter zones whose countries list includes the requested country (JS-side)
      const matchingZones = (zones as ZoneWithRates[]).filter((z) =>
        (z.countries as string[]).includes(dto.country),
      );

      if (matchingZones.length === 0) {
        return { rates: [] };
      }

      const rates: CalculatedRateDto[] = [];

      for (const zone of matchingZones) {
        for (const rate of zone.rates) {
          // Weight constraint checks (only applied when weight is provided)
          if (dto.weight !== undefined) {
            const weight = dto.weight;
            if (rate.min_weight !== null && weight < parseFloat(rate.min_weight.toString())) {
              continue;
            }
            if (rate.max_weight !== null && weight > parseFloat(rate.max_weight.toString())) {
              continue;
            }
          }

          // Minimum order amount constraint
          if (
            rate.min_order_amount !== null &&
            dto.order_amount < parseFloat(rate.min_order_amount.toString())
          ) {
            continue;
          }

          rates.push({
            id: rate.id,
            name: rate.name,
            carrier: rate.carrier,
            price: rate.price.toString(),
            estimated_days: rate.estimated_days,
          });
        }
      }

      return { rates };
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

  private async assertZone(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
    zoneId: string,
  ): Promise<ShippingZone> {
    const zone = await tx.shippingZone.findFirst({
      where: { id: zoneId, tenant_id: tenantId, store_id: storeId },
    });
    if (!zone) {
      throw new AppException('NOT_FOUND', 'Shipping zone not found');
    }
    return zone;
  }

  private async assertRate(
    tx: PrismaClient,
    tenantId: string,
    zoneId: string,
    rateId: string,
  ): Promise<ShippingRate> {
    const rate = await tx.shippingRate.findFirst({
      where: { id: rateId, zone_id: zoneId, tenant_id: tenantId },
    });
    if (!rate) {
      throw new AppException('NOT_FOUND', 'Shipping rate not found');
    }
    return rate;
  }

  private toZoneDto(zone: ShippingZone): ShippingZoneDto {
    return {
      id: zone.id,
      tenant_id: zone.tenant_id,
      store_id: zone.store_id,
      name: zone.name,
      countries: Array.isArray(zone.countries) ? (zone.countries as string[]) : [],
      is_active: zone.is_active,
      created_at: zone.created_at.toISOString(),
      updated_at: zone.updated_at.toISOString(),
    };
  }

  private toRateDto(rate: ShippingRate): ShippingRateDto {
    return {
      id: rate.id,
      zone_id: rate.zone_id,
      tenant_id: rate.tenant_id,
      name: rate.name,
      carrier: rate.carrier,
      price: rate.price.toString(),
      min_weight: rate.min_weight !== null ? rate.min_weight.toString() : null,
      max_weight: rate.max_weight !== null ? rate.max_weight.toString() : null,
      min_order_amount: rate.min_order_amount !== null ? rate.min_order_amount.toString() : null,
      estimated_days: rate.estimated_days,
      is_active: rate.is_active,
      created_at: rate.created_at.toISOString(),
    };
  }
}
