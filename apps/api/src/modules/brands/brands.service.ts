import { Injectable, Logger } from '@nestjs/common';
import { Brand } from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { CreateBrandDto, UpdateBrandDto } from './dto/index.js';

export interface BrandDto {
  id: string;
  tenant_id: string;
  store_id: string;
  name: string;
  handle: string;
  description: string | null;
  logo_url: string | null;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class BrandsService {
  private readonly logger = new Logger(BrandsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, storeId: string): Promise<BrandDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const store = await tx.store.findFirst({
        where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!store) {
        throw new AppException('NOT_FOUND', 'Store not found');
      }

      const brands = await tx.brand.findMany({
        where: { store_id: storeId, tenant_id: tenantId, deleted_at: null },
        orderBy: { name: 'asc' },
      });

      return brands.map((b) => this.toDto(b));
    });
  }

  async findOne(tenantId: string, storeId: string, id: string): Promise<BrandDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const store = await tx.store.findFirst({
        where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!store) {
        throw new AppException('NOT_FOUND', 'Store not found');
      }

      const brand = await tx.brand.findFirst({
        where: { id, store_id: storeId, tenant_id: tenantId, deleted_at: null },
      });

      if (!brand) {
        throw new AppException('NOT_FOUND', 'Brand not found');
      }

      return this.toDto(brand);
    });
  }

  async create(tenantId: string, storeId: string, dto: CreateBrandDto): Promise<BrandDto> {
    try {
      return await this.prisma.withTenantContext(tenantId, async (tx) => {
        const store = await tx.store.findFirst({
          where: { id: storeId, tenant_id: tenantId, deleted_at: null },
        });
        if (!store) {
          throw new AppException('NOT_FOUND', 'Store not found');
        }

        const existing = await tx.brand.findUnique({
          where: { store_id_handle: { store_id: storeId, handle: dto.handle } },
        });
        if (existing) {
          throw new AppException('CONFLICT', 'Brand handle already exists in this store', {
            field: 'handle',
          });
        }

        const brand = await tx.brand.create({
          data: {
            tenant_id: tenantId,
            store_id: storeId,
            name: dto.name,
            handle: dto.handle,
            description: dto.description,
            logo_url: dto.logo_url,
          },
        });

        this.logger.log({ brandId: brand.id, storeId }, 'Brand created');
        return this.toDto(brand);
      });
    } catch (err) {
      if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppException('CONFLICT', 'Brand handle already exists in this store', {
          field: 'handle',
        });
      }
      throw err;
    }
  }

  async update(
    tenantId: string,
    storeId: string,
    id: string,
    dto: UpdateBrandDto,
  ): Promise<BrandDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const store = await tx.store.findFirst({
        where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!store) {
        throw new AppException('NOT_FOUND', 'Store not found');
      }

      const brand = await tx.brand.findFirst({
        where: { id, store_id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!brand) {
        throw new AppException('NOT_FOUND', 'Brand not found');
      }

      if (dto.handle !== undefined && dto.handle !== brand.handle) {
        const conflict = await tx.brand.findUnique({
          where: { store_id_handle: { store_id: storeId, handle: dto.handle } },
        });
        if (conflict) {
          throw new AppException('CONFLICT', 'Brand handle already exists in this store', {
            field: 'handle',
          });
        }
      }

      const updated = await tx.brand.update({
        where: { id },
        data: {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.handle !== undefined && { handle: dto.handle }),
          ...(dto.description !== undefined && { description: dto.description }),
          ...(dto.logo_url !== undefined && { logo_url: dto.logo_url }),
        },
      });

      this.logger.log({ brandId: id, patch: Object.keys(dto) }, 'Brand updated');
      return this.toDto(updated);
    });
  }

  async remove(tenantId: string, storeId: string, id: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const store = await tx.store.findFirst({
        where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!store) {
        throw new AppException('NOT_FOUND', 'Store not found');
      }

      const brand = await tx.brand.findFirst({
        where: { id, store_id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!brand) {
        throw new AppException('NOT_FOUND', 'Brand not found');
      }

      await tx.brand.update({
        where: { id },
        data: { deleted_at: new Date() },
      });

      this.logger.log({ brandId: id, storeId }, 'Brand soft-deleted');
    });
  }

  private toDto(brand: Brand): BrandDto {
    return {
      id: brand.id,
      tenant_id: brand.tenant_id,
      store_id: brand.store_id,
      name: brand.name,
      handle: brand.handle,
      description: brand.description,
      logo_url: brand.logo_url,
      created_at: brand.created_at.toISOString(),
      updated_at: brand.updated_at.toISOString(),
    };
  }
}
