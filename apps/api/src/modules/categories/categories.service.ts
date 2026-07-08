import { Injectable, Logger } from '@nestjs/common';
import { Category } from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { CreateCategoryDto, UpdateCategoryDto } from './dto/index.js';

export interface CategoryDto {
  id: string;
  tenant_id: string;
  store_id: string;
  parent_id: string | null;
  name: string;
  handle: string;
  description: string | null;
  position: number;
  children_count?: number;
  children?: CategoryDto[];
  created_at: string;
  updated_at: string;
}

type CategoryWithExtras = Category & {
  _count?: { children: number };
  children?: Category[];
};

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, storeId: string): Promise<CategoryDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const store = await tx.store.findFirst({
        where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!store) {
        throw new AppException('NOT_FOUND', 'Store not found');
      }

      const categories = await tx.category.findMany({
        where: { store_id: storeId, tenant_id: tenantId, deleted_at: null },
        include: { _count: { select: { children: true } } },
        orderBy: [{ position: 'asc' }, { name: 'asc' }],
      });

      return categories.map((c) => this.toDto(c));
    });
  }

  async findOne(tenantId: string, storeId: string, id: string): Promise<CategoryDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const store = await tx.store.findFirst({
        where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!store) {
        throw new AppException('NOT_FOUND', 'Store not found');
      }

      const category = await tx.category.findFirst({
        where: { id, store_id: storeId, tenant_id: tenantId, deleted_at: null },
        include: {
          children: {
            where: { deleted_at: null },
            orderBy: [{ position: 'asc' }, { name: 'asc' }],
          },
        },
      });

      if (!category) {
        throw new AppException('NOT_FOUND', 'Category not found');
      }

      return this.toDto(category);
    });
  }

  async create(tenantId: string, storeId: string, dto: CreateCategoryDto): Promise<CategoryDto> {
    try {
      return await this.prisma.withTenantContext(tenantId, async (tx) => {
        const store = await tx.store.findFirst({
          where: { id: storeId, tenant_id: tenantId, deleted_at: null },
        });
        if (!store) {
          throw new AppException('NOT_FOUND', 'Store not found');
        }

        const existing = await tx.category.findUnique({
          where: { store_id_handle: { store_id: storeId, handle: dto.handle } },
        });
        if (existing) {
          throw new AppException('CONFLICT', 'Category handle already exists in this store', {
            field: 'handle',
          });
        }

        if (dto.parent_id !== undefined) {
          const parent = await tx.category.findFirst({
            where: {
              id: dto.parent_id,
              store_id: storeId,
              tenant_id: tenantId,
              deleted_at: null,
            },
          });
          if (!parent) {
            throw new AppException('NOT_FOUND', 'Parent category not found');
          }
        }

        const category = await tx.category.create({
          data: {
            tenant_id: tenantId,
            store_id: storeId,
            name: dto.name,
            handle: dto.handle,
            description: dto.description,
            parent_id: dto.parent_id,
            position: dto.position ?? 0,
          },
        });

        this.logger.log({ categoryId: category.id, storeId }, 'Category created');
        return this.toDto(category);
      });
    } catch (err) {
      if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppException('CONFLICT', 'Category handle already exists in this store', {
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
    dto: UpdateCategoryDto,
  ): Promise<CategoryDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const store = await tx.store.findFirst({
        where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!store) {
        throw new AppException('NOT_FOUND', 'Store not found');
      }

      const category = await tx.category.findFirst({
        where: { id, store_id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!category) {
        throw new AppException('NOT_FOUND', 'Category not found');
      }

      if (dto.handle !== undefined && dto.handle !== category.handle) {
        const conflict = await tx.category.findUnique({
          where: { store_id_handle: { store_id: storeId, handle: dto.handle } },
        });
        if (conflict) {
          throw new AppException('CONFLICT', 'Category handle already exists in this store', {
            field: 'handle',
          });
        }
      }

      if (dto.parent_id !== undefined && dto.parent_id !== category.parent_id) {
        if (dto.parent_id === id) {
          throw new AppException('UNPROCESSABLE', 'A category cannot be its own parent', {
            field: 'parent_id',
          });
        }
        const parent = await tx.category.findFirst({
          where: {
            id: dto.parent_id,
            store_id: storeId,
            tenant_id: tenantId,
            deleted_at: null,
          },
        });
        if (!parent) {
          throw new AppException('NOT_FOUND', 'Parent category not found');
        }
      }

      const updated = await tx.category.update({
        where: { id },
        data: {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.handle !== undefined && { handle: dto.handle }),
          ...(dto.description !== undefined && { description: dto.description }),
          ...(dto.parent_id !== undefined && { parent_id: dto.parent_id }),
          ...(dto.position !== undefined && { position: dto.position }),
        },
      });

      this.logger.log({ categoryId: id, patch: Object.keys(dto) }, 'Category updated');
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

      const category = await tx.category.findFirst({
        where: { id, store_id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!category) {
        throw new AppException('NOT_FOUND', 'Category not found');
      }

      const now = new Date();

      // Soft-delete direct children in the same transaction.
      await tx.category.updateMany({
        where: { parent_id: id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        data: { deleted_at: now },
      });

      await tx.category.update({
        where: { id },
        data: { deleted_at: now },
      });

      this.logger.log({ categoryId: id, storeId }, 'Category soft-deleted');
    });
  }

  private toDto(cat: CategoryWithExtras): CategoryDto {
    return {
      id: cat.id,
      tenant_id: cat.tenant_id,
      store_id: cat.store_id,
      parent_id: cat.parent_id,
      name: cat.name,
      handle: cat.handle,
      description: cat.description,
      position: cat.position,
      ...(cat._count !== undefined && { children_count: cat._count.children }),
      ...(cat.children !== undefined && { children: cat.children.map((c) => this.toDto(c)) }),
      created_at: cat.created_at.toISOString(),
      updated_at: cat.updated_at.toISOString(),
    };
  }
}
