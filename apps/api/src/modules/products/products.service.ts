import { Injectable, Logger } from '@nestjs/common';
import {
  Prisma,
  Product,
  ProductMedia,
  ProductMediaType,
  ProductOption,
  ProductOptionValue,
  ProductStatus,
  ProductVariant,
  WeightUnit,
} from '@prisma/client';
import { PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import {
  AddMediaDto,
  CreateOptionDto,
  CreateOptionValueDto,
  CreateProductDto,
  CreateVariantDto,
  ListProductsQueryDto,
  UpdateProductDto,
  UpdateVariantDto,
} from './dto/index.js';

// ---- Output DTO interfaces ----

export interface ProductOptionValueDto {
  id: string;
  option_id: string;
  value: string;
  position: number;
}

export interface ProductOptionDto {
  id: string;
  product_id: string;
  name: string;
  position: number;
  values: ProductOptionValueDto[];
}

export interface ProductVariantDto {
  id: string;
  product_id: string;
  store_id: string;
  sku: string | null;
  barcode: string | null;
  price: string;
  compare_at_price: string | null;
  cost: string | null;
  weight: string | null;
  weight_unit: WeightUnit;
  inventory_quantity: number;
  track_inventory: boolean;
  continue_selling_when_out: boolean;
  option1_value_id: string | null;
  option2_value_id: string | null;
  option3_value_id: string | null;
  option1_value: string | null;
  option2_value: string | null;
  option3_value: string | null;
  image_url: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface ProductMediaDto {
  id: string;
  product_id: string;
  url: string;
  alt: string | null;
  type: ProductMediaType;
  position: number;
  created_at: string;
}

export interface ProductListItemDto {
  id: string;
  tenant_id: string;
  store_id: string;
  category_id: string | null;
  brand_id: string | null;
  title: string;
  handle: string;
  status: ProductStatus;
  vendor: string | null;
  product_type: string | null;
  tags: string[];
  published_at: string | null;
  created_at: string;
  updated_at: string;
  variant_count: number;
  media_count: number;
  thumbnail_url: string | null;
}

export interface ProductDetailDto extends ProductListItemDto {
  description: string | null;
  seo_title: string | null;
  seo_description: string | null;
  metadata: Record<string, unknown>;
  options: ProductOptionDto[];
  variants: ProductVariantDto[];
  media: ProductMediaDto[];
}

export interface ProductListResult {
  data: ProductListItemDto[];
  meta: { total: number; page: number; limit: number };
}

// ---- Internal Prisma payload shapes ----

type ProductWithCounts = Product & {
  _count: { variants: number; media: number };
  media: ProductMedia[];
};

type ProductWithDetails = Product & {
  options: (ProductOption & { values: ProductOptionValue[] })[];
  variants: (ProductVariant & {
    option1_value: ProductOptionValue | null;
    option2_value: ProductOptionValue | null;
    option3_value: ProductOptionValue | null;
  })[];
  media: ProductMedia[];
};

type VariantWithOptions = ProductVariant & {
  option1_value: ProductOptionValue | null;
  option2_value: ProductOptionValue | null;
  option3_value: ProductOptionValue | null;
};

type OptionWithValues = ProductOption & { values: ProductOptionValue[] };

// ---- Detail include shape (reused across create / update / findOne) ----
const DETAIL_INCLUDE = {
  options: {
    orderBy: { position: 'asc' as const },
    include: { values: { orderBy: { position: 'asc' as const } } },
  },
  variants: {
    where: { deleted_at: null },
    orderBy: { position: 'asc' as const },
    include: {
      option1_value: true as const,
      option2_value: true as const,
      option3_value: true as const,
    },
  },
  media: { orderBy: { position: 'asc' as const } },
} satisfies Prisma.ProductInclude;

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ---- Products ----

  async list(
    tenantId: string,
    storeId: string,
    query: ListProductsQueryDto,
  ): Promise<ProductListResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStoreExists(tx, tenantId, storeId);

      const page = query.page ?? 1;
      const limit = query.limit ?? 25;
      const skip = (page - 1) * limit;

      const where: Prisma.ProductWhereInput = {
        tenant_id: tenantId,
        store_id: storeId,
        deleted_at: null,
        ...(query.status !== undefined && { status: query.status }),
        ...(query.category_id !== undefined && { category_id: query.category_id }),
        ...(query.brand_id !== undefined && { brand_id: query.brand_id }),
        ...(query.search !== undefined && {
          title: { contains: query.search, mode: Prisma.QueryMode.insensitive },
        }),
      };

      const [total, products] = await Promise.all([
        tx.product.count({ where }),
        tx.product.findMany({
          where,
          include: {
            _count: {
              select: { variants: { where: { deleted_at: null } }, media: true },
            },
            media: { take: 1, orderBy: { position: 'asc' } },
          },
          skip,
          take: limit,
          orderBy: { created_at: 'desc' },
        }),
      ]);

      return {
        data: (products as ProductWithCounts[]).map((p) => this.toListItemDto(p)),
        meta: { total, page, limit },
      };
    });
  }

  async findOne(tenantId: string, storeId: string, id: string): Promise<ProductDetailDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const product = await tx.product.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        include: DETAIL_INCLUDE,
      });

      if (!product) {
        throw new AppException('NOT_FOUND', 'Product not found');
      }

      return this.toDetailDto(product as ProductWithDetails);
    });
  }

  async create(
    tenantId: string,
    storeId: string,
    dto: CreateProductDto,
  ): Promise<ProductDetailDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStoreExists(tx, tenantId, storeId);

      const handleTaken = await tx.product.findFirst({
        where: { store_id: storeId, handle: dto.handle, deleted_at: null },
        select: { id: true },
      });
      if (handleTaken) {
        throw new AppException('CONFLICT', 'Product handle is already taken in this store', {
          field: 'handle',
        });
      }

      const publishedAt =
        dto.status === ProductStatus.active ? new Date() : undefined;

      const product = await tx.product.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          title: dto.title,
          handle: dto.handle,
          description: dto.description,
          status: dto.status ?? ProductStatus.draft,
          vendor: dto.vendor,
          product_type: dto.product_type,
          tags: dto.tags ?? [],
          category_id: dto.category_id,
          brand_id: dto.brand_id,
          seo_title: dto.seo_title,
          seo_description: dto.seo_description,
          published_at: publishedAt,
          variants: {
            create: {
              tenant_id: tenantId,
              store_id: storeId,
              price: 0,
              position: 0,
              track_inventory: false,
            },
          },
        },
        include: DETAIL_INCLUDE,
      });

      this.logger.log({ productId: product.id, storeId }, 'Product created');
      return this.toDetailDto(product as ProductWithDetails);
    });
  }

  async update(
    tenantId: string,
    storeId: string,
    id: string,
    dto: UpdateProductDto,
  ): Promise<ProductDetailDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.product.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        select: { id: true, status: true, published_at: true },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Product not found');
      }

      if (dto.handle !== undefined) {
        const handleTaken = await tx.product.findFirst({
          where: {
            store_id: storeId,
            handle: dto.handle,
            deleted_at: null,
            id: { not: id },
          },
          select: { id: true },
        });
        if (handleTaken) {
          throw new AppException('CONFLICT', 'Product handle is already taken in this store', {
            field: 'handle',
          });
        }
      }

      let publishedAt: Date | undefined = undefined;
      if (dto.status === ProductStatus.active && existing.published_at === null) {
        publishedAt = new Date();
      }

      const product = await tx.product.update({
        where: { id },
        data: {
          ...(dto.title !== undefined && { title: dto.title }),
          ...(dto.handle !== undefined && { handle: dto.handle }),
          ...(dto.description !== undefined && { description: dto.description }),
          ...(dto.status !== undefined && { status: dto.status }),
          ...(dto.vendor !== undefined && { vendor: dto.vendor }),
          ...(dto.product_type !== undefined && { product_type: dto.product_type }),
          ...(dto.tags !== undefined && { tags: dto.tags }),
          ...(dto.category_id !== undefined && { category_id: dto.category_id }),
          ...(dto.brand_id !== undefined && { brand_id: dto.brand_id }),
          ...(dto.seo_title !== undefined && { seo_title: dto.seo_title }),
          ...(dto.seo_description !== undefined && { seo_description: dto.seo_description }),
          ...(publishedAt !== undefined && { published_at: publishedAt }),
        },
        include: DETAIL_INCLUDE,
      });

      this.logger.log({ productId: id, patch: Object.keys(dto) }, 'Product updated');
      return this.toDetailDto(product as ProductWithDetails);
    });
  }

  async remove(tenantId: string, storeId: string, id: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const product = await tx.product.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        select: { id: true },
      });
      if (!product) {
        throw new AppException('NOT_FOUND', 'Product not found');
      }

      const now = new Date();
      await tx.product.update({ where: { id }, data: { deleted_at: now } });
      await tx.productVariant.updateMany({
        where: { product_id: id, deleted_at: null },
        data: { deleted_at: now },
      });

      this.logger.log({ productId: id }, 'Product soft-deleted');
    });
  }

  // ---- Options ----

  async listOptions(tenantId: string, productId: string): Promise<ProductOptionDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const options = await tx.productOption.findMany({
        where: { product_id: productId, tenant_id: tenantId },
        orderBy: { position: 'asc' },
        include: { values: { orderBy: { position: 'asc' } } },
      });
      return options.map((o) => this.toOptionDto(o));
    });
  }

  async createOption(
    tenantId: string,
    storeId: string,
    productId: string,
    dto: CreateOptionDto,
  ): Promise<ProductOptionDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertProductExists(tx, tenantId, storeId, productId);

      const option = await tx.productOption.create({
        data: {
          product_id: productId,
          tenant_id: tenantId,
          name: dto.name,
          position: dto.position ?? 0,
        },
        include: { values: { orderBy: { position: 'asc' } } },
      });

      return this.toOptionDto(option);
    });
  }

  async deleteOption(tenantId: string, productId: string, optionId: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const option = await tx.productOption.findFirst({
        where: { id: optionId, product_id: productId, tenant_id: tenantId },
        select: { id: true },
      });
      if (!option) {
        throw new AppException('NOT_FOUND', 'Option not found');
      }
      // Values cascade-deleted by FK (onDelete: Cascade on ProductOptionValue → ProductOption)
      await tx.productOption.delete({ where: { id: optionId } });
    });
  }

  // ---- Option Values ----

  async createOptionValue(
    tenantId: string,
    productId: string,
    optionId: string,
    dto: CreateOptionValueDto,
  ): Promise<ProductOptionValueDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const option = await tx.productOption.findFirst({
        where: { id: optionId, product_id: productId, tenant_id: tenantId },
        select: { id: true },
      });
      if (!option) {
        throw new AppException('NOT_FOUND', 'Option not found');
      }

      const value = await tx.productOptionValue.create({
        data: {
          option_id: optionId,
          product_id: productId,
          tenant_id: tenantId,
          value: dto.value,
          position: dto.position ?? 0,
        },
      });

      return this.toOptionValueDto(value);
    });
  }

  async deleteOptionValue(
    tenantId: string,
    productId: string,
    optionId: string,
    valueId: string,
  ): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const value = await tx.productOptionValue.findFirst({
        where: { id: valueId, option_id: optionId, product_id: productId, tenant_id: tenantId },
        select: { id: true },
      });
      if (!value) {
        throw new AppException('NOT_FOUND', 'Option value not found');
      }
      await tx.productOptionValue.delete({ where: { id: valueId } });
    });
  }

  // ---- Variants ----

  async listVariants(tenantId: string, productId: string): Promise<ProductVariantDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const variants = await tx.productVariant.findMany({
        where: { product_id: productId, tenant_id: tenantId, deleted_at: null },
        orderBy: { position: 'asc' },
        include: {
          option1_value: true,
          option2_value: true,
          option3_value: true,
        },
      });
      return (variants as VariantWithOptions[]).map((v) => this.toVariantDto(v));
    });
  }

  async createVariant(
    tenantId: string,
    storeId: string,
    productId: string,
    dto: CreateVariantDto,
  ): Promise<ProductVariantDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertProductExists(tx, tenantId, storeId, productId);

      const variant = await tx.productVariant.create({
        data: {
          product_id: productId,
          tenant_id: tenantId,
          store_id: storeId,
          sku: dto.sku,
          barcode: dto.barcode,
          price: dto.price,
          compare_at_price: dto.compare_at_price,
          cost: dto.cost,
          weight: dto.weight,
          weight_unit: dto.weight_unit ?? WeightUnit.kg,
          inventory_quantity: dto.inventory_quantity ?? 0,
          track_inventory: dto.track_inventory ?? true,
          continue_selling_when_out: dto.continue_selling_when_out ?? false,
          option1_value_id: dto.option1_value_id,
          option2_value_id: dto.option2_value_id,
          option3_value_id: dto.option3_value_id,
          image_url: dto.image_url,
          position: dto.position ?? 0,
        },
        include: {
          option1_value: true,
          option2_value: true,
          option3_value: true,
        },
      });

      return this.toVariantDto(variant as VariantWithOptions);
    });
  }

  async updateVariant(
    tenantId: string,
    productId: string,
    variantId: string,
    dto: UpdateVariantDto,
  ): Promise<ProductVariantDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.productVariant.findFirst({
        where: { id: variantId, product_id: productId, tenant_id: tenantId, deleted_at: null },
        select: { id: true },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Variant not found');
      }

      const variant = await tx.productVariant.update({
        where: { id: variantId },
        data: {
          ...(dto.sku !== undefined && { sku: dto.sku }),
          ...(dto.barcode !== undefined && { barcode: dto.barcode }),
          ...(dto.price !== undefined && { price: dto.price }),
          ...(dto.compare_at_price !== undefined && { compare_at_price: dto.compare_at_price }),
          ...(dto.cost !== undefined && { cost: dto.cost }),
          ...(dto.weight !== undefined && { weight: dto.weight }),
          ...(dto.weight_unit !== undefined && { weight_unit: dto.weight_unit }),
          ...(dto.inventory_quantity !== undefined && {
            inventory_quantity: dto.inventory_quantity,
          }),
          ...(dto.track_inventory !== undefined && { track_inventory: dto.track_inventory }),
          ...(dto.continue_selling_when_out !== undefined && {
            continue_selling_when_out: dto.continue_selling_when_out,
          }),
          ...(dto.option1_value_id !== undefined && { option1_value_id: dto.option1_value_id }),
          ...(dto.option2_value_id !== undefined && { option2_value_id: dto.option2_value_id }),
          ...(dto.option3_value_id !== undefined && { option3_value_id: dto.option3_value_id }),
          ...(dto.image_url !== undefined && { image_url: dto.image_url }),
          ...(dto.position !== undefined && { position: dto.position }),
        },
        include: {
          option1_value: true,
          option2_value: true,
          option3_value: true,
        },
      });

      return this.toVariantDto(variant as VariantWithOptions);
    });
  }

  async removeVariant(tenantId: string, productId: string, variantId: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const variant = await tx.productVariant.findFirst({
        where: { id: variantId, product_id: productId, tenant_id: tenantId, deleted_at: null },
        select: { id: true },
      });
      if (!variant) {
        throw new AppException('NOT_FOUND', 'Variant not found');
      }
      await tx.productVariant.update({
        where: { id: variantId },
        data: { deleted_at: new Date() },
      });
    });
  }

  // ---- Media ----

  async listMedia(tenantId: string, productId: string): Promise<ProductMediaDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const media = await tx.productMedia.findMany({
        where: { product_id: productId, tenant_id: tenantId },
        orderBy: { position: 'asc' },
      });
      return media.map((m) => this.toMediaDto(m));
    });
  }

  async addMedia(
    tenantId: string,
    storeId: string,
    productId: string,
    dto: AddMediaDto,
  ): Promise<ProductMediaDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertProductExists(tx, tenantId, storeId, productId);

      const media = await tx.productMedia.create({
        data: {
          product_id: productId,
          tenant_id: tenantId,
          store_id: storeId,
          url: dto.url,
          alt: dto.alt,
          type: dto.type ?? ProductMediaType.image,
          position: dto.position ?? 0,
        },
      });

      return this.toMediaDto(media);
    });
  }

  async removeMedia(tenantId: string, productId: string, mediaId: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const media = await tx.productMedia.findFirst({
        where: { id: mediaId, product_id: productId, tenant_id: tenantId },
        select: { id: true },
      });
      if (!media) {
        throw new AppException('NOT_FOUND', 'Media not found');
      }
      await tx.productMedia.delete({ where: { id: mediaId } });
    });
  }

  async setThumbnail(tenantId: string, productId: string, mediaId: string): Promise<ProductMediaDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const all = await tx.productMedia.findMany({
        where: { product_id: productId, tenant_id: tenantId },
        orderBy: { position: 'asc' },
      });
      if (!all.find((m) => m.id === mediaId)) {
        throw new AppException('NOT_FOUND', 'Media not found');
      }
      const others = all.filter((m) => m.id !== mediaId);
      await tx.productMedia.update({ where: { id: mediaId }, data: { position: 0 } });
      await Promise.all(
        others.map((m, i) => tx.productMedia.update({ where: { id: m.id }, data: { position: i + 1 } })),
      );
      const updated = await tx.productMedia.findMany({
        where: { product_id: productId, tenant_id: tenantId },
        orderBy: { position: 'asc' },
      });
      return updated.map((m) => this.toMediaDto(m));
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

  private async assertProductExists(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
    productId: string,
  ): Promise<void> {
    const product = await tx.product.findFirst({
      where: { id: productId, tenant_id: tenantId, store_id: storeId, deleted_at: null },
      select: { id: true },
    });
    if (!product) {
      throw new AppException('NOT_FOUND', 'Product not found');
    }
  }

  private toListItemDto(p: ProductWithCounts): ProductListItemDto {
    return {
      id: p.id,
      tenant_id: p.tenant_id,
      store_id: p.store_id,
      category_id: p.category_id,
      brand_id: p.brand_id,
      title: p.title,
      handle: p.handle,
      status: p.status,
      vendor: p.vendor,
      product_type: p.product_type,
      tags: Array.isArray(p.tags) ? (p.tags as string[]) : [],
      published_at: p.published_at?.toISOString() ?? null,
      created_at: p.created_at.toISOString(),
      updated_at: p.updated_at.toISOString(),
      variant_count: p._count.variants,
      media_count: p._count.media,
      thumbnail_url: p.media[0]?.url ?? null,
    };
  }

  private toDetailDto(p: ProductWithDetails): ProductDetailDto {
    return {
      id: p.id,
      tenant_id: p.tenant_id,
      store_id: p.store_id,
      category_id: p.category_id,
      brand_id: p.brand_id,
      title: p.title,
      handle: p.handle,
      description: p.description,
      status: p.status,
      vendor: p.vendor,
      product_type: p.product_type,
      tags: Array.isArray(p.tags) ? (p.tags as string[]) : [],
      seo_title: p.seo_title,
      seo_description: p.seo_description,
      metadata: p.metadata as Record<string, unknown>,
      published_at: p.published_at?.toISOString() ?? null,
      created_at: p.created_at.toISOString(),
      updated_at: p.updated_at.toISOString(),
      variant_count: p.variants.length,
      media_count: p.media.length,
      thumbnail_url: p.media[0]?.url ?? null,
      options: p.options.map((o) => this.toOptionDto(o)),
      variants: p.variants.map((v) => this.toVariantDto(v)),
      media: p.media.map((m) => this.toMediaDto(m)),
    };
  }

  private toOptionDto(o: OptionWithValues): ProductOptionDto {
    return {
      id: o.id,
      product_id: o.product_id,
      name: o.name,
      position: o.position,
      values: o.values.map((v) => this.toOptionValueDto(v)),
    };
  }

  private toOptionValueDto(v: ProductOptionValue): ProductOptionValueDto {
    return {
      id: v.id,
      option_id: v.option_id,
      value: v.value,
      position: v.position,
    };
  }

  private toVariantDto(v: VariantWithOptions): ProductVariantDto {
    return {
      id: v.id,
      product_id: v.product_id,
      store_id: v.store_id,
      sku: v.sku,
      barcode: v.barcode,
      price: v.price.toString(),
      compare_at_price: v.compare_at_price?.toString() ?? null,
      cost: v.cost?.toString() ?? null,
      weight: v.weight?.toString() ?? null,
      weight_unit: v.weight_unit,
      inventory_quantity: v.inventory_quantity,
      track_inventory: v.track_inventory,
      continue_selling_when_out: v.continue_selling_when_out,
      option1_value_id: v.option1_value_id,
      option2_value_id: v.option2_value_id,
      option3_value_id: v.option3_value_id,
      option1_value: v.option1_value?.value ?? null,
      option2_value: v.option2_value?.value ?? null,
      option3_value: v.option3_value?.value ?? null,
      image_url: v.image_url,
      position: v.position,
      created_at: v.created_at.toISOString(),
      updated_at: v.updated_at.toISOString(),
    };
  }

  private toMediaDto(m: ProductMedia): ProductMediaDto {
    return {
      id: m.id,
      product_id: m.product_id,
      url: m.url,
      alt: m.alt,
      type: m.type,
      position: m.position,
      created_at: m.created_at.toISOString(),
    };
  }
}
