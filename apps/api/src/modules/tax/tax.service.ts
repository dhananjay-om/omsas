import { Injectable } from '@nestjs/common';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { CreateTaxRateDto, PreviewTaxDto, UpdateTaxConfigDto, UpdateTaxRateDto } from './dto/index.js';
import { calculateTax, TaxLineInput, TaxOrderResult } from './tax.engine.js';

@Injectable()
export class TaxService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Tax Config ─────────────────────────────────────────────────────────────

  async getConfig(tenantId: string, storeId: string) {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.taxConfig.findUnique({ where: { store_id: storeId } }),
    );
  }

  async upsertConfig(tenantId: string, storeId: string, dto: UpdateTaxConfigDto) {
    const state = await this.prisma.indianState.findUnique({
      where: { code: dto.origin_state_code },
    });
    if (!state) {
      throw new AppException('VALIDATION_ERROR', 'Invalid state code', {
        field: 'origin_state_code',
      });
    }

    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.taxConfig.upsert({
        where: { store_id: storeId },
        create: {
          tenant_id: tenantId,
          store_id: storeId,
          ...dto,
        },
        update: dto,
      }),
    );
  }

  // ── Tax Rates ──────────────────────────────────────────────────────────────

  async listRates(tenantId: string, storeId: string) {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.taxRate.findMany({
        where: { store_id: storeId, tenant_id: tenantId },
        orderBy: { created_at: 'asc' },
      }),
    );
  }

  async createRate(tenantId: string, storeId: string, dto: CreateTaxRateDto) {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      if (dto.is_default) {
        await tx.taxRate.updateMany({
          where: { store_id: storeId },
          data: { is_default: false },
        });
      }
      return tx.taxRate.create({
        data: { tenant_id: tenantId, store_id: storeId, ...dto },
      });
    });
  }

  async updateRate(tenantId: string, storeId: string, rateId: string, dto: UpdateTaxRateDto) {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.taxRate.findFirst({
        where: { id: rateId, store_id: storeId },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Tax rate not found');
      }
      if (dto.is_default) {
        await tx.taxRate.updateMany({
          where: { store_id: storeId },
          data: { is_default: false },
        });
      }
      return tx.taxRate.update({ where: { id: rateId }, data: dto });
    });
  }

  async deleteRate(tenantId: string, storeId: string, rateId: string) {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.taxRate.findFirst({
        where: { id: rateId, store_id: storeId },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Tax rate not found');
      }
      await tx.taxRate.delete({ where: { id: rateId } });
    });
  }

  // ── Indian States ──────────────────────────────────────────────────────────

  async listStates() {
    // IndianState has no tenant_id — query directly without tenant context
    return this.prisma.indianState.findMany({ orderBy: { name: 'asc' } });
  }

  // ── Tax Calculation (called by checkout) ───────────────────────────────────

  async calculateForOrder(
    tenantId: string,
    storeId: string,
    lineInputs: TaxLineInput[],
    customerStateCode: string,
  ): Promise<TaxOrderResult> {
    const [config, rates] = await Promise.all([
      this.prisma.withTenantContext(tenantId, (tx) =>
        tx.taxConfig.findUnique({ where: { store_id: storeId } }),
      ),
      this.prisma.withTenantContext(tenantId, (tx) =>
        tx.taxRate.findMany({ where: { store_id: storeId } }),
      ),
    ]);

    const taxRatesMap = new Map(rates.map((r) => [r.id, r]));
    const defaultRate = rates.find((r) => r.is_default) ?? null;

    return calculateTax(config, taxRatesMap, defaultRate, lineInputs, customerStateCode);
  }

  // ── Preview (API endpoint) ─────────────────────────────────────────────────

  async previewTax(tenantId: string, storeId: string, dto: PreviewTaxDto): Promise<TaxOrderResult> {
    const lineInputs: TaxLineInput[] = [
      {
        quantity: 1,
        unit_price: dto.amount,
        tax_rate_id: dto.tax_rate_id ?? null,
        is_tax_exempt: false,
      },
    ];
    return this.calculateForOrder(tenantId, storeId, lineInputs, dto.customer_state_code);
  }
}
