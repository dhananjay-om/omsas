import { Injectable, Logger } from '@nestjs/common';
import { Store, StoreStatus } from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { CreateStoreDto, UpdateStoreDto } from './dto/index.js';

export interface StoreDto {
  id: string;
  tenant_id: string;
  handle: string;
  name: string;
  currency: string;
  timezone: string;
  status: StoreStatus;
  languages: string[];
  created_at: string;
  updated_at: string;
}

/** Allowed status transitions enforced at the service layer. */
const ALLOWED_TRANSITIONS: Partial<Record<StoreStatus, StoreStatus[]>> = {
  [StoreStatus.draft]: [StoreStatus.active],
  [StoreStatus.active]: [StoreStatus.archived],
};

@Injectable()
export class StoresService {
  private readonly logger = new Logger(StoresService.name);

  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string): Promise<StoreDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const stores = await tx.store.findMany({
        where: { tenant_id: tenantId, deleted_at: null },
        orderBy: { created_at: 'asc' },
      });
      return stores.map((s) => this.toDto(s));
    });
  }

  async findOne(tenantId: string, storeId: string): Promise<StoreDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const store = await tx.store.findFirst({
        where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!store) {
        throw new AppException('NOT_FOUND', 'Store not found');
      }
      return this.toDto(store);
    });
  }

  async create(tenantId: string, _userId: string, dto: CreateStoreDto): Promise<StoreDto> {
    // Verify handle is globally unique — bypass RLS to query across all tenants.
    const handleTaken = await this.prisma.withTenantContext(null, async (tx) => {
      return (await tx.store.findUnique({ where: { handle: dto.handle } })) !== null;
    });
    if (handleTaken) {
      throw new AppException('CONFLICT', 'Store handle is already taken', { field: 'handle' });
    }

    try {
      return await this.prisma.withTenantContext(tenantId, async (tx) => {
        const store = await tx.store.create({
          data: {
            tenant_id: tenantId,
            handle: dto.handle,
            name: dto.name,
            currency: dto.currency,
            timezone: dto.timezone,
            languages: dto.languages ?? [],
          },
        });
        return this.toDto(store);
      });
    } catch (err) {
      // Guard against a race-condition between the pre-check and the insert.
      if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppException('CONFLICT', 'Store handle is already taken', { field: 'handle' });
      }
      throw err;
    }
  }

  async update(tenantId: string, storeId: string, dto: UpdateStoreDto): Promise<StoreDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const store = await tx.store.findFirst({
        where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!store) {
        throw new AppException('NOT_FOUND', 'Store not found');
      }

      if (dto.status !== undefined) {
        const allowed = ALLOWED_TRANSITIONS[store.status];
        if (!allowed?.includes(dto.status)) {
          throw new AppException(
            'UNPROCESSABLE',
            `Status transition from '${store.status}' to '${dto.status}' is not allowed`,
            { field: 'status' },
          );
        }
      }

      const updated = await tx.store.update({
        where: { id: storeId },
        data: {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.currency !== undefined && { currency: dto.currency }),
          ...(dto.timezone !== undefined && { timezone: dto.timezone }),
          ...(dto.languages !== undefined && { languages: dto.languages }),
          ...(dto.status !== undefined && { status: dto.status }),
        },
      });

      this.logger.log({ storeId, patch: Object.keys(dto) }, 'Store updated');
      return this.toDto(updated);
    });
  }

  async remove(tenantId: string, storeId: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const store = await tx.store.findFirst({
        where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!store) {
        throw new AppException('NOT_FOUND', 'Store not found');
      }

      await tx.store.update({
        where: { id: storeId },
        data: { deleted_at: new Date(), status: StoreStatus.deleted },
      });

      this.logger.log({ storeId }, 'Store soft-deleted');
    });
  }

  private toDto(store: Store): StoreDto {
    return {
      id: store.id,
      tenant_id: store.tenant_id,
      handle: store.handle,
      name: store.name,
      currency: store.currency,
      timezone: store.timezone,
      status: store.status,
      languages: Array.isArray(store.languages) ? (store.languages as string[]) : [],
      created_at: store.created_at.toISOString(),
      updated_at: store.updated_at.toISOString(),
    };
  }
}
