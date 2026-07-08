import { Injectable, Logger } from '@nestjs/common';
import {
  Collection,
  CollectionProduct,
  CollectionType,
  Product,
  ProductMedia,
  ProductStatus,
} from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { AddProductToCollectionDto, CreateCollectionDto, UpdateCollectionDto } from './dto/index.js';

// ---------------------------------------------------------------------------
// Internal Prisma payload shapes
// ---------------------------------------------------------------------------

type CollectionRow = Collection & { _count: { products: number } };

type CollectionDetailRow = CollectionRow & {
  products: Array<CollectionProduct & { product: Product & { media: ProductMedia[] } }>;
};

// ---------------------------------------------------------------------------
// Public response DTOs
// ---------------------------------------------------------------------------

export interface CollectionDto {
  id: string;
  tenant_id: string;
  store_id: string;
  title: string;
  handle: string;
  description: string | null;
  type: CollectionType;
  sort_order: string;
  image_url: string | null;
  published_at: string | null;
  product_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProductInCollectionDto {
  id: string;
  tenant_id: string;
  store_id: string;
  title: string;
  handle: string;
  status: ProductStatus;
  image_url: string | null;
  position: number;
}

export interface CollectionDetailDto extends CollectionDto {
  products: ProductInCollectionDto[];
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

@Injectable()
export class CollectionsService {
  private readonly logger = new Logger(CollectionsService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── List ────────────────────────────────────────────────────────────────

  async list(tenantId: string, storeId: string): Promise<CollectionDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.requireStore(tx, tenantId, storeId);

      const collections = await tx.collection.findMany({
        where: { store_id: storeId, tenant_id: tenantId, deleted_at: null },
        include: { _count: { select: { products: true } } },
        orderBy: { created_at: 'desc' },
      });

      return collections.map((c) => this.toDto(c as CollectionRow));
    });
  }

  // ── Find one ─────────────────────────────────────────────────────────────

  async findOne(tenantId: string, storeId: string, id: string): Promise<CollectionDetailDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const collection = await tx.collection.findFirst({
        where: { id, store_id: storeId, tenant_id: tenantId, deleted_at: null },
        include: {
          _count: { select: { products: true } },
          products: {
            where: { product: { deleted_at: null } },
            include: {
              product: {
                include: { media: { orderBy: { position: 'asc' }, take: 1 } },
              },
            },
            orderBy: { position: 'asc' },
            take: 50,
          },
        },
      });

      if (!collection) {
        throw new AppException('NOT_FOUND', 'Collection not found');
      }

      return this.toDetailDto(collection as CollectionDetailRow);
    });
  }

  // ── Create ───────────────────────────────────────────────────────────────

  async create(tenantId: string, storeId: string, dto: CreateCollectionDto): Promise<CollectionDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.requireStore(tx, tenantId, storeId);

      // Pre-check for handle uniqueness (race-condition guard added via P2002 catch below).
      const handleTaken = await tx.collection.findUnique({
        where: { store_id_handle: { store_id: storeId, handle: dto.handle } },
      });
      if (handleTaken) {
        throw new AppException('CONFLICT', 'Collection handle is already taken for this store', {
          field: 'handle',
        });
      }

      try {
        const collection = await tx.collection.create({
          data: {
            tenant_id: tenantId,
            store_id: storeId,
            title: dto.title,
            handle: dto.handle,
            ...(dto.description !== undefined && { description: dto.description }),
            ...(dto.type !== undefined && { type: dto.type }),
            ...(dto.image_url !== undefined && { image_url: dto.image_url }),
          },
          include: { _count: { select: { products: true } } },
        });

        this.logger.log({ collectionId: collection.id, storeId }, 'Collection created');
        return this.toDto(collection as CollectionRow);
      } catch (err) {
        if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
          throw new AppException('CONFLICT', 'Collection handle is already taken for this store', {
            field: 'handle',
          });
        }
        throw err;
      }
    });
  }

  // ── Update ───────────────────────────────────────────────────────────────

  async update(
    tenantId: string,
    storeId: string,
    id: string,
    dto: UpdateCollectionDto,
  ): Promise<CollectionDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.collection.findFirst({
        where: { id, store_id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Collection not found');
      }

      try {
        const updated = await tx.collection.update({
          where: { id },
          data: {
            ...(dto.title !== undefined && { title: dto.title }),
            ...(dto.handle !== undefined && { handle: dto.handle }),
            ...(dto.description !== undefined && { description: dto.description }),
            ...(dto.type !== undefined && { type: dto.type }),
            ...(dto.image_url !== undefined && { image_url: dto.image_url }),
            // published: true → set published_at to now (idempotent if already set)
            // published: false → clear published_at
            ...(dto.published === true && { published_at: existing.published_at ?? new Date() }),
            ...(dto.published === false && { published_at: null }),
          },
          include: { _count: { select: { products: true } } },
        });

        this.logger.log({ collectionId: id, patch: Object.keys(dto) }, 'Collection updated');
        return this.toDto(updated as CollectionRow);
      } catch (err) {
        if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
          throw new AppException('CONFLICT', 'Collection handle is already taken for this store', {
            field: 'handle',
          });
        }
        throw err;
      }
    });
  }

  // ── Remove (soft delete) ─────────────────────────────────────────────────

  async remove(tenantId: string, storeId: string, id: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.collection.findFirst({
        where: { id, store_id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Collection not found');
      }

      await tx.collection.update({
        where: { id },
        data: { deleted_at: new Date() },
      });

      // CollectionProduct rows are not removed on soft-delete; they cascade on hard-delete
      // via the FK onDelete: Cascade defined in the schema.
      this.logger.log({ collectionId: id, storeId }, 'Collection soft-deleted');
    });
  }

  // ── Product membership ───────────────────────────────────────────────────

  async listProducts(
    tenantId: string,
    storeId: string,
    collectionId: string,
  ): Promise<ProductInCollectionDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.requireCollection(tx, tenantId, storeId, collectionId);

      const rows = await tx.collectionProduct.findMany({
        where: {
          collection_id: collectionId,
          tenant_id: tenantId,
          product: { deleted_at: null },
        },
        include: {
          product: {
            include: { media: { orderBy: { position: 'asc' }, take: 1 } },
          },
        },
        orderBy: { position: 'asc' },
      });

      return rows.map((r) =>
        this.toProductDto(
          r.product as Product & { media: ProductMedia[] },
          r.position,
        ),
      );
    });
  }

  async addProduct(
    tenantId: string,
    storeId: string,
    collectionId: string,
    productId: string,
    dto: AddProductToCollectionDto,
  ): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.requireCollection(tx, tenantId, storeId, collectionId);

      // Verify product belongs to the same store and tenant.
      const product = await tx.product.findFirst({
        where: { id: productId, store_id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!product) {
        throw new AppException('NOT_FOUND', 'Product not found');
      }

      // Detect duplicates before create to surface a clean CONFLICT error.
      const existing = await tx.collectionProduct.findUnique({
        where: {
          collection_id_product_id: { collection_id: collectionId, product_id: productId },
        },
      });
      if (existing) {
        throw new AppException('CONFLICT', 'Product is already in this collection');
      }

      await tx.collectionProduct.create({
        data: {
          collection_id: collectionId,
          product_id: productId,
          tenant_id: tenantId,
          position: dto.position ?? 0,
        },
      });

      this.logger.log({ collectionId, productId, storeId }, 'Product added to collection');
    });
  }

  async removeProduct(
    tenantId: string,
    collectionId: string,
    productId: string,
  ): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      // Ownership: verify collection belongs to this tenant (store not required for removal).
      const collection = await tx.collection.findFirst({
        where: { id: collectionId, tenant_id: tenantId, deleted_at: null },
      });
      if (!collection) {
        throw new AppException('NOT_FOUND', 'Collection not found');
      }

      const row = await tx.collectionProduct.findUnique({
        where: {
          collection_id_product_id: { collection_id: collectionId, product_id: productId },
        },
      });
      if (!row) {
        throw new AppException('NOT_FOUND', 'Product is not in this collection');
      }

      await tx.collectionProduct.delete({
        where: {
          collection_id_product_id: { collection_id: collectionId, product_id: productId },
        },
      });

      this.logger.log({ collectionId, productId }, 'Product removed from collection');
    });
  }

  // ── Private helpers ──────────────────────────────────────────────────────

  /**
   * Asserts the store exists and belongs to the tenant inside the current RLS context.
   * Throws NOT_FOUND if absent.
   */
  private async requireStore(
    tx: Parameters<Parameters<PrismaService['withTenantContext']>[1]>[0],
    tenantId: string,
    storeId: string,
  ): Promise<void> {
    const store = await tx.store.findFirst({
      where: { id: storeId, tenant_id: tenantId, deleted_at: null },
    });
    if (!store) {
      throw new AppException('NOT_FOUND', 'Store not found');
    }
  }

  /**
   * Asserts the collection exists, belongs to the given store and tenant, and is not deleted.
   * Throws NOT_FOUND if absent.
   */
  private async requireCollection(
    tx: Parameters<Parameters<PrismaService['withTenantContext']>[1]>[0],
    tenantId: string,
    storeId: string,
    collectionId: string,
  ): Promise<void> {
    const collection = await tx.collection.findFirst({
      where: { id: collectionId, store_id: storeId, tenant_id: tenantId, deleted_at: null },
    });
    if (!collection) {
      throw new AppException('NOT_FOUND', 'Collection not found');
    }
  }

  private toDto(raw: CollectionRow): CollectionDto {
    return {
      id: raw.id,
      tenant_id: raw.tenant_id,
      store_id: raw.store_id,
      title: raw.title,
      handle: raw.handle,
      description: raw.description ?? null,
      type: raw.type,
      sort_order: raw.sort_order,
      image_url: raw.image_url ?? null,
      published_at: raw.published_at?.toISOString() ?? null,
      product_count: raw._count.products,
      created_at: raw.created_at.toISOString(),
      updated_at: raw.updated_at.toISOString(),
    };
  }

  private toDetailDto(raw: CollectionDetailRow): CollectionDetailDto {
    return {
      ...this.toDto(raw),
      products: raw.products.map((cp) =>
        this.toProductDto(
          cp.product as Product & { media: ProductMedia[] },
          cp.position,
        ),
      ),
    };
  }

  private toProductDto(
    product: Product & { media: ProductMedia[] },
    position: number,
  ): ProductInCollectionDto {
    return {
      id: product.id,
      tenant_id: product.tenant_id,
      store_id: product.store_id,
      title: product.title,
      handle: product.handle,
      status: product.status,
      image_url: product.media[0]?.url ?? null,
      position,
    };
  }
}
