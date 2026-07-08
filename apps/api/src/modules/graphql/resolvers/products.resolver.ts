import { Args, ID, Int, Query, Resolver } from '@nestjs/graphql';

import { AppException } from '../../../common/app-exception.js';
import { TenantContext } from '../../../tenancy/tenant-context.js';
import {
  ProductDetailDto,
  ProductListItemDto,
  ProductVariantDto,
  ProductsService,
} from '../../products/products.service.js';
import { ProductType, ProductVariantType } from '../types/product.type.js';

@Resolver(() => ProductType)
export class ProductsResolver {
  constructor(
    private readonly productsService: ProductsService,
    private readonly ctx: TenantContext,
  ) {}

  @Query(() => [ProductType], { description: 'List products for a store.' })
  async products(
    @Args('storeId', { type: () => ID }) storeId: string,
    @Args('page', { type: () => Int, nullable: true, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, nullable: true, defaultValue: 25 }) limit: number,
  ): Promise<ProductType[]> {
    const tenantId = this.ctx.requireTenant();
    const result = await this.productsService.list(tenantId, storeId, { page, limit });
    return result.data.map((p) => this.fromListItem(p));
  }

  @Query(() => ProductType, { nullable: true, description: 'Fetch a single product by ID.' })
  async product(
    @Args('storeId', { type: () => ID }) storeId: string,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<ProductType | null> {
    const tenantId = this.ctx.requireTenant();
    try {
      const p = await this.productsService.findOne(tenantId, storeId, id);
      return this.fromDetail(p);
    } catch (err) {
      if (err instanceof AppException && err.code === 'NOT_FOUND') {
        return null;
      }
      throw err;
    }
  }

  // ── Private mappers ──────────────────────────────────────────────────────

  private fromListItem(p: ProductListItemDto): ProductType {
    return {
      id: p.id,
      name: p.title,
      handle: p.handle,
      description: null,
      status: p.status,
      variants: [],
      created_at: p.created_at,
    };
  }

  private fromDetail(p: ProductDetailDto): ProductType {
    return {
      id: p.id,
      name: p.title,
      handle: p.handle,
      description: p.description,
      status: p.status,
      variants: p.variants.map((v) => this.fromVariant(v)),
      created_at: p.created_at,
    };
  }

  private fromVariant(v: ProductVariantDto): ProductVariantType {
    return {
      id: v.id,
      sku: v.sku,
      price: v.price,
      inventory_quantity: v.inventory_quantity,
    };
  }
}
