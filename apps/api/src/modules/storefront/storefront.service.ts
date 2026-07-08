import { Injectable, Logger } from '@nestjs/common';
import {
  ContentStatus,
  OrderStatus,
  Prisma,
  ProductOption,
  ProductOptionValue,
  ProductStatus,
} from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';
import { DiscountsService, DiscountDto } from '../discounts/discounts.service.js';
import { TaxService } from '../tax/tax.service.js';
import { TaxLineInput } from '../tax/tax.engine.js';
import { ThemeService, PublishedThemeConfig } from '../theme/theme.service.js';

import { ListStorefrontBlogPostsQueryDto, ListStorefrontProductsQueryDto } from './dto/index.js';

// ---------------------------------------------------------------------------
// Internal Prisma payload types
// ---------------------------------------------------------------------------

/** Minimal variant price shape returned from `select: { price: true }`. */
interface VariantPriceOnly {
  price: { toString(): string };
}

/** Minimal media URL shape returned from `select: { url: true }`. */
interface MediaUrlOnly {
  url: string;
}

interface ProductListPayload {
  id: string;
  title: string;
  handle: string;
  description: string | null;
  variants: VariantPriceOnly[];
  media: MediaUrlOnly[];
}

interface VariantDetailPayload {
  id: string;
  sku: string | null;
  price: { toString(): string };
  compare_at_price: { toString(): string } | null;
  inventory_quantity: number;
  track_inventory: boolean;
  continue_selling_when_out: boolean;
  option1_value: ProductOptionValue | null;
  option2_value: ProductOptionValue | null;
  option3_value: ProductOptionValue | null;
}

interface MediaDetailPayload {
  url: string;
  alt: string | null;
}

interface ProductDetailPayload {
  id: string;
  title: string;
  handle: string;
  description: string | null;
  options: Array<ProductOption & { values: ProductOptionValue[] }>;
  variants: VariantDetailPayload[];
  media: MediaDetailPayload[];
}

// ---------------------------------------------------------------------------
// Public response DTOs
// ---------------------------------------------------------------------------

export interface StorefrontPriceRange {
  min: string;
  max: string;
}

export interface StorefrontProductListItemDto {
  id: string;
  /** Mapped from `Product.title`. */
  name: string;
  handle: string;
  description: string | null;
  price_range: StorefrontPriceRange;
  media: Array<{ url: string }>;
  variants_count: number;
}

export interface StorefrontVariantDto {
  id: string;
  sku: string | null;
  price: string;
  compare_at_price: string | null;
  options: {
    option1: string | null;
    option2: string | null;
    option3: string | null;
  };
  inventory_quantity: number;
}

export interface StorefrontProductOptionDto {
  name: string;
  values: string[];
}

export interface StorefrontProductDetailDto {
  id: string;
  /** Mapped from `Product.title`. */
  name: string;
  handle: string;
  description: string | null;
  options: StorefrontProductOptionDto[];
  variants: StorefrontVariantDto[];
  media: Array<{ url: string; alt: string | null }>;
}

export interface StorefrontCollectionDto {
  id: string;
  /** Mapped from `Collection.title`. */
  name: string;
  handle: string;
  description: string | null;
  image_url: string | null;
  products_count: number;
}

export interface StorefrontPageDto {
  id: string;
  title: string;
  handle: string;
  body_html: string | null;
  seo_title: string | null;
  seo_description: string | null;
  published_at: string | null;
}

export interface StorefrontBlogPostDto {
  id: string;
  title: string;
  handle: string;
  body_html: string | null;
  excerpt: string | null;
  author: string;
  tags: string[];
  cover_image_url: string | null;
  seo_title: string | null;
  seo_description: string | null;
  published_at: string | null;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: { total: number; page: number; limit: number };
}

export interface CheckoutLineItemInput {
  variant_id: string;
  quantity: number;
}

export interface CheckoutInput {
  customer: { name: string; email: string; phone?: string };
  shipping_address: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postal_code: string;
    country_code: string;
  };
  line_items: CheckoutLineItemInput[];
  shipping_rate_id?: string;
  payment_method: 'cod' | 'card';
  discount_code?: string;
  customer_state_code?: string;
  buyer_gstin?: string;
}

export interface CheckoutResult {
  order_id: string;
  order_number: number;
  total: string;
  payment_method: 'cod' | 'card';
  client_secret: null;
}

export interface PublicShippingRateDto {
  id: string;
  name: string;
  price: string;
  estimated_days: number | null;
  carrier: string;
}

export interface PublicOrderDto {
  id: string;
  order_number: number;
  status: string;
  payment_method: string;
  total: string;
  currency: string;
  shipping_name: string | null;
  shipping_address1: string | null;
  shipping_city: string | null;
  shipping_country_code: string | null;
  created_at: string;
  line_items: Array<{
    title: string;
    variant_title: string | null;
    quantity: number;
    price: string;
    image_url: string | null;
  }>;
}

export interface PublicTrackingDto {
  order_number: number;
  status: string;
  payment_method: string;
  total: string;
  currency: string;
  created_at: string;
  shipping_name: string | null;
  shipping_address: string | null;
  line_items: Array<{
    title: string;
    variant_title: string | null;
    quantity: number;
    price: string;
  }>;
  fulfillments: Array<{
    id: string;
    status: string;
    tracking_company: string | null;
    tracking_number: string | null;
    tracking_url: string | null;
    shipped_at: string | null;
    delivered_at: string | null;
    estimated_delivery_date: string | null;
  }>;
}

// ---------------------------------------------------------------------------
// Resolved store context
// ---------------------------------------------------------------------------

interface StoreContext {
  storeId: string;
  tenantId: string;
}

// ---------------------------------------------------------------------------
// Prisma include shapes (reused constants)
// ---------------------------------------------------------------------------

const PRODUCT_LIST_INCLUDE = {
  variants: {
    where: { deleted_at: null as null },
    select: { price: true as const },
  },
  media: {
    orderBy: { position: 'asc' as const },
    select: { url: true as const },
  },
} as const;

const PRODUCT_DETAIL_INCLUDE = {
  options: {
    orderBy: { position: 'asc' as const },
    include: { values: { orderBy: { position: 'asc' as const } } },
  },
  variants: {
    where: {
      deleted_at: null as null,
    },
    orderBy: { position: 'asc' as const },
    include: {
      option1_value: true as const,
      option2_value: true as const,
      option3_value: true as const,
    },
  },
  media: {
    orderBy: { position: 'asc' as const },
    select: { url: true as const, alt: true as const },
  },
} as const;

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

@Injectable()
export class StorefrontService {
  private readonly logger = new Logger(StorefrontService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly discountsService: DiscountsService,
    private readonly taxService: TaxService,
    private readonly themeService: ThemeService,
  ) {}

  // ── Store resolution ─────────────────────────────────────────────────────

  /**
   * Resolves a store by its URL handle.
   *
   * Uses `withTenantContext(null)` (super-admin bypass) because the tenant is
   * not yet known at this point — the store handle is a globally-unique slug.
   */
  async findStoreHandleByDomain(domain: string): Promise<string> {
    const record = await this.prisma.withTenantContext(null, async (tx) => {
      return tx.domain.findUnique({
        where: { domain },
        select: { store: { select: { handle: true, deleted_at: true } } },
      });
    });
    if (!record || !record.store || record.store.deleted_at) {
      throw new AppException('NOT_FOUND', 'No store found for this domain');
    }
    return record.store.handle;
  }

  async findStoreByHandle(handleOrId: string): Promise<StoreContext> {
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const isUuid = UUID_REGEX.test(handleOrId);
    const store = await this.prisma.withTenantContext(null, async (tx) => {
      return tx.store.findFirst({
        where: {
          ...(isUuid
            ? { OR: [{ handle: handleOrId }, { id: handleOrId }] }
            : { handle: handleOrId }),
          deleted_at: null,
        },
        select: { id: true, tenant_id: true },
      });
    });

    if (!store) {
      throw new AppException('NOT_FOUND', 'Store not found');
    }

    return { storeId: store.id, tenantId: store.tenant_id };
  }

  // ── Products ─────────────────────────────────────────────────────────────

  async listProducts(
    storeHandle: string,
    query: ListStorefrontProductsQueryDto,
  ): Promise<PaginatedResult<StorefrontProductListItemDto>> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const page = query.page ?? 1;
      const limit = query.limit ?? 25;
      const skip = (page - 1) * limit;

      const where = {
        store_id: storeId,
        tenant_id: tenantId,
        status: ProductStatus.active,
        deleted_at: null,
        ...(query.collection_handle !== undefined && {
          collections: {
            some: {
              collection: {
                handle: query.collection_handle,
                deleted_at: null,
              },
            },
          },
        }),
      };

      const [total, products] = await Promise.all([
        tx.product.count({ where }),
        tx.product.findMany({
          where,
          include: PRODUCT_LIST_INCLUDE,
          skip,
          take: limit,
          orderBy: { created_at: 'desc' },
        }),
      ]);

      this.logger.debug({ storeHandle, page, limit, total }, 'Storefront: listed products');

      return {
        data: (products as unknown as ProductListPayload[]).map((p) =>
          this.toProductListItemDto(p),
        ),
        meta: { total, page, limit },
      };
    });
  }

  async findProduct(
    storeHandle: string,
    productHandle: string,
  ): Promise<StorefrontProductDetailDto> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const product = await tx.product.findFirst({
        where: {
          store_id: storeId,
          tenant_id: tenantId,
          handle: productHandle,
          status: ProductStatus.active,
          deleted_at: null,
        },
        include: PRODUCT_DETAIL_INCLUDE,
      });

      if (!product) {
        throw new AppException('NOT_FOUND', 'Product not found');
      }

      return this.toProductDetailDto(product as unknown as ProductDetailPayload);
    });
  }

  // ── Collections ──────────────────────────────────────────────────────────

  async listCollections(storeHandle: string): Promise<StorefrontCollectionDto[]> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const collections = await tx.collection.findMany({
        where: {
          store_id: storeId,
          tenant_id: tenantId,
          deleted_at: null,
          published_at: { not: null },
        },
        include: {
          _count: { select: { products: true } },
        },
        orderBy: { created_at: 'asc' },
      });

      return collections.map((c) =>
        this.toCollectionDto(
          c as typeof c & { _count: { products: number } },
        ),
      );
    });
  }

  async listCollectionProducts(
    storeHandle: string,
    collectionHandle: string,
    query: ListStorefrontProductsQueryDto,
  ): Promise<PaginatedResult<StorefrontProductListItemDto>> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      // Resolve collection by handle — must be published and not deleted.
      const collection = await tx.collection.findFirst({
        where: {
          store_id: storeId,
          tenant_id: tenantId,
          handle: collectionHandle,
          deleted_at: null,
          published_at: { not: null },
        },
        select: { id: true },
      });

      if (!collection) {
        throw new AppException('NOT_FOUND', 'Collection not found');
      }

      const page = query.page ?? 1;
      const limit = query.limit ?? 25;
      const skip = (page - 1) * limit;

      const where = {
        store_id: storeId,
        tenant_id: tenantId,
        status: ProductStatus.active,
        deleted_at: null,
        collections: {
          some: { collection_id: collection.id },
        },
      };

      const [total, products] = await Promise.all([
        tx.product.count({ where }),
        tx.product.findMany({
          where,
          include: PRODUCT_LIST_INCLUDE,
          skip,
          take: limit,
          orderBy: { created_at: 'desc' },
        }),
      ]);

      return {
        data: (products as unknown as ProductListPayload[]).map((p) =>
          this.toProductListItemDto(p),
        ),
        meta: { total, page, limit },
      };
    });
  }

  // ── Pages ────────────────────────────────────────────────────────────────

  async listPages(storeHandle: string): Promise<StorefrontPageDto[]> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const pages = await tx.page.findMany({
        where: {
          store_id: storeId,
          tenant_id: tenantId,
          status: ContentStatus.published,
          deleted_at: null,
        },
        orderBy: { published_at: 'desc' },
      });

      return pages.map((p) => ({
        id: p.id,
        title: p.title,
        handle: p.handle,
        body_html: p.body_html,
        seo_title: p.seo_title,
        seo_description: p.seo_description,
        published_at: p.published_at?.toISOString() ?? null,
      }));
    });
  }

  // ── Blog Posts ───────────────────────────────────────────────────────────

  async listBlogPosts(
    storeHandle: string,
    query: ListStorefrontBlogPostsQueryDto,
  ): Promise<PaginatedResult<StorefrontBlogPostDto>> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const page = query.page ?? 1;
      const limit = query.limit ?? 10;
      const skip = (page - 1) * limit;

      const where = {
        store_id: storeId,
        tenant_id: tenantId,
        status: ContentStatus.published,
        deleted_at: null,
      };

      const [total, posts] = await Promise.all([
        tx.blogPost.count({ where }),
        tx.blogPost.findMany({
          where,
          orderBy: [{ published_at: 'desc' }, { created_at: 'desc' }],
          skip,
          take: limit,
        }),
      ]);

      return {
        data: posts.map((p) => ({
          id: p.id,
          title: p.title,
          handle: p.handle,
          body_html: p.body_html,
          excerpt: p.excerpt,
          author: p.author,
          tags: Array.isArray(p.tags) ? (p.tags as string[]) : [],
          cover_image_url: p.cover_image_url,
          seo_title: p.seo_title,
          seo_description: p.seo_description,
          published_at: p.published_at?.toISOString() ?? null,
        })),
        meta: { total, page, limit },
      };
    });
  }

  // ── Menus ────────────────────────────────────────────────────────────────

  async getMenuByHandle(
    storeHandle: string,
    menuHandle: string,
  ): Promise<{ title: string; items: { id: string; title: string; link_type: string; link_value: string | null; position: number }[] } | null> {
    const { tenantId, storeId } = await this.findStoreByHandle(storeHandle);
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const menu = await tx.menu.findFirst({
        where: { store_id: storeId, handle: menuHandle, tenant_id: tenantId },
        include: {
          items: {
            orderBy: { position: 'asc' },
            select: { id: true, title: true, link_type: true, link_value: true, position: true },
          },
        },
      });
      if (!menu) return null;
      return {
        title: menu.title,
        items: menu.items,
      };
    });
  }

  // ── Active theme ─────────────────────────────────────────────────────────

  /**
   * Returns the active theme's slug, name, and published customizations for
   * a store identified by its URL handle. Returns `null` if no active theme
   * is set. Uses `withTenantContext(null)` (RLS bypass) because the tenant
   * is resolved from the store handle rather than a JWT claim.
   */
  async getStoreTheme(
    handle: string,
  ): Promise<{ slug: string; name: string; customizations: Record<string, unknown> } | null> {
    return this.prisma.withTenantContext(null, async (tx) => {
      const store = await tx.store.findFirst({
        where: { OR: [{ handle }, { id: handle }], deleted_at: null },
        select: { id: true },
      });
      if (!store) return null;

      const storeTheme = await tx.storeTheme.findFirst({
        where: { store_id: store.id, is_active: true },
        select: {
          published_customizations: true,
          theme: { select: { slug: true, name: true } },
        },
      });
      if (!storeTheme) return null;

      return {
        slug: storeTheme.theme.slug,
        name: storeTheme.theme.name,
        customizations: storeTheme.published_customizations as Record<string, unknown>,
      };
    });
  }

  /**
   * Returns the full published theme configuration including sections, banners,
   * and custom CSS. Used by storefronts that need the complete rendering config.
   */
  async getThemeConfig(handle: string): Promise<PublishedThemeConfig | null> {
    const { storeId, tenantId } = await this.findStoreByHandle(handle);
    return this.themeService.getPublishedThemeConfig(storeId, tenantId);
  }

  // ── Shipping Rates ───────────────────────────────────────────────────────

  async listPublicShippingRates(
    storeHandle: string,
    countryCode: string,
  ): Promise<PublicShippingRateDto[]> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const zones = await tx.shippingZone.findMany({
        where: { store_id: storeId, tenant_id: tenantId, is_active: true },
        include: { rates: { where: { is_active: true } } },
      });

      const rates: PublicShippingRateDto[] = [];

      for (const zone of zones) {
        const zoneCountries = zone.countries as string[];
        const matches =
          zoneCountries.length === 0 || zoneCountries.includes(countryCode);

        if (matches) {
          for (const rate of zone.rates) {
            rates.push({
              id: rate.id,
              name: rate.name,
              price: rate.price.toFixed(2),
              estimated_days: rate.estimated_days,
              carrier: rate.carrier,
            });
          }
        }
      }

      if (rates.length === 0) {
        return [
          {
            id: 'free',
            name: 'Standard Shipping',
            price: '0.00',
            estimated_days: 7,
            carrier: 'standard',
          },
        ];
      }

      return rates;
    });
  }

  // ── Checkout ─────────────────────────────────────────────────────────────

  async checkout(storeHandle: string, input: CheckoutInput): Promise<CheckoutResult> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      // ── Step 3: Validate variants + check inventory ──────────────────────
      interface CollectedVariantEntry {
        productId: string;
        productTitle: string;
        sku: string | null;
        priceStr: string;
        imageUrl: string | null;
      }

      const variantMap = new Map<
        string,
        { entry: CollectedVariantEntry; quantity: number }
      >();

      for (const item of input.line_items) {
        const variant = await tx.productVariant.findFirst({
          where: { id: item.variant_id, store_id: storeId, tenant_id: tenantId },
          include: {
            product: {
              select: {
                title: true,
                media: { take: 1, select: { url: true } },
              },
            },
          },
        });

        if (!variant) {
          throw new AppException('NOT_FOUND', `Variant ${item.variant_id} not found`);
        }
        if (variant.inventory_quantity < item.quantity) {
          throw new AppException(
            'VALIDATION_ERROR',
            `Insufficient inventory for ${variant.product.title}`,
          );
        }

        variantMap.set(item.variant_id, {
          entry: {
            productId: variant.product_id,
            productTitle: variant.product.title,
            sku: variant.sku,
            priceStr: variant.price.toString(),
            imageUrl: variant.product.media[0]?.url ?? null,
          },
          quantity: item.quantity,
        });
      }

      // ── Step 4: Upsert customer ──────────────────────────────────────────
      const nameParts = input.customer.name.trim().split(' ');
      const firstName = nameParts[0] ?? '';
      const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : null;

      let customer = await tx.customer.findFirst({
        where: { store_id: storeId, tenant_id: tenantId, email: input.customer.email },
      });

      if (!customer) {
        customer = await tx.customer.create({
          data: {
            tenant_id: tenantId,
            store_id: storeId,
            email: input.customer.email,
            first_name: firstName,
            last_name: lastName,
            phone: input.customer.phone ?? null,
          },
        });
      }

      // ── Step 5: Resolve shipping rate price ──────────────────────────────
      let shippingAmount = new Prisma.Decimal(0);

      if (input.shipping_rate_id && input.shipping_rate_id !== 'free') {
        const rate = await tx.shippingRate.findFirst({
          where: { id: input.shipping_rate_id, tenant_id: tenantId },
        });
        if (rate) {
          shippingAmount = rate.price;
        }
      }

      // ── Step 6: Calculate totals ─────────────────────────────────────────
      let subtotal = new Prisma.Decimal(0);
      for (const { entry, quantity } of variantMap.values()) {
        subtotal = subtotal.add(new Prisma.Decimal(entry.priceStr).mul(quantity));
      }

      // ── Step 6a: Calculate GST tax ───────────────────────────────────────
      const productIds = Array.from(variantMap.values())
        .map((v) => v.entry.productId)
        .filter(Boolean);

      const products =
        productIds.length > 0
          ? await tx.product.findMany({
              where: { id: { in: productIds } },
              select: { id: true, tax_rate_id: true, is_tax_exempt: true },
            })
          : [];
      const productMap = new Map(products.map((p) => [p.id, p]));

      const taxLineInputs: TaxLineInput[] = Array.from(variantMap.entries()).map(
        ([, { entry, quantity }]) => {
          const prod = productMap.get(entry.productId);
          return {
            quantity,
            unit_price: parseFloat(entry.priceStr),
            tax_rate_id: prod?.tax_rate_id ?? null,
            is_tax_exempt: prod?.is_tax_exempt ?? false,
          };
        },
      );

      const customerStateCode = input.customer_state_code ?? '';
      const taxResult = customerStateCode
        ? await this.taxService.calculateForOrder(
            tenantId,
            storeId,
            taxLineInputs,
            customerStateCode,
          )
        : {
            tax_type: 'EXEMPT' as const,
            lines: [] as Array<{
              hsn_code: string;
              tax_rate: number;
              taxable_amount: number;
              cgst_amount: number;
              sgst_amount: number;
              igst_amount: number;
              tax_amount: number;
            }>,
            cgst_total: 0,
            sgst_total: 0,
            igst_total: 0,
            tax_total: 0,
          };

      // ── Step 6b: Apply discount code if provided ──────────────────────────
      let discountId: string | null = null;
      let discountDecimal = new Prisma.Decimal(0);
      let appliedCode: string | null = null;

      if (input.discount_code) {
        try {
          const lineItemsForDiscount = Array.from(variantMap.entries()).map(
            ([variantId, { entry, quantity }]) => ({
              variant_id: variantId,
              quantity,
              price: parseFloat(entry.priceStr),
            }),
          );
          const discountResult = await this.discountsService.validateCodeInTx(
            tx,
            tenantId,
            storeId,
            input.discount_code,
            lineItemsForDiscount,
            customer.id,
          );
          discountId = discountResult.discount_id;
          discountDecimal = new Prisma.Decimal(discountResult.amount_saved.toFixed(2));
          appliedCode = discountResult.code ?? input.discount_code;
        } catch {
          // Silently ignore discount failures — never block checkout
          this.logger.warn(
            { code: input.discount_code },
            'Storefront: discount validation failed during checkout, ignoring',
          );
        }
      }

      const taxDecimal = new Prisma.Decimal(taxResult.tax_total.toFixed(2));
      const rawTotal = subtotal.add(shippingAmount).sub(discountDecimal).add(taxDecimal);
      const total = rawTotal.isNegative() ? new Prisma.Decimal(0) : rawTotal;

      // ── Step 7: Get next order number ────────────────────────────────────
      const lastOrder = await tx.order.findFirst({
        where: { store_id: storeId },
        orderBy: { order_number: 'desc' },
        select: { order_number: true },
      });
      const orderNumber = (lastOrder?.order_number ?? 0) + 1;

      // ── Step 8: Create order ─────────────────────────────────────────────
      const order = await tx.order.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          customer_id: customer.id,
          order_number: orderNumber,
          email: input.customer.email,
          status: input.payment_method === 'cod' ? OrderStatus.confirmed : OrderStatus.pending,
          payment_method: input.payment_method,
          currency: 'USD',
          subtotal,
          discount_id: discountId,
          discount_amount: discountDecimal,
          discount_code: appliedCode,
          tax_amount: taxDecimal,
          tax_type: taxResult.tax_type === 'EXEMPT' ? null : taxResult.tax_type,
          buyer_gstin: input.buyer_gstin ?? null,
          cgst_total: new Prisma.Decimal(taxResult.cgst_total.toFixed(2)),
          sgst_total: new Prisma.Decimal(taxResult.sgst_total.toFixed(2)),
          igst_total: new Prisma.Decimal(taxResult.igst_total.toFixed(2)),
          shipping_amount: shippingAmount,
          total,
          shipping_name: input.customer.name,
          shipping_address1: input.shipping_address.line1,
          shipping_address2: input.shipping_address.line2 ?? null,
          shipping_city: input.shipping_address.city,
          shipping_province: input.shipping_address.state,
          shipping_country_code: input.shipping_address.country_code,
          shipping_zip: input.shipping_address.postal_code,
          shipping_phone: input.customer.phone ?? null,
        },
      });

      // ── Step 9: Create order line items ──────────────────────────────────
      await tx.orderLineItem.createMany({
        data: Array.from(variantMap.entries()).map(([variantId, { entry, quantity }], i) => {
          const taxLine = taxResult.lines[i];
          return {
            order_id: order.id,
            tenant_id: tenantId,
            store_id: storeId,
            product_id: entry.productId,
            variant_id: variantId,
            title: entry.productTitle,
            variant_title: null,
            sku: entry.sku,
            quantity,
            price: new Prisma.Decimal(entry.priceStr),
            image_url: entry.imageUrl,
            hsn_code: taxLine?.hsn_code ?? null,
            tax_rate: new Prisma.Decimal((taxLine?.tax_rate ?? 0).toFixed(2)),
            taxable_amount: new Prisma.Decimal((taxLine?.taxable_amount ?? 0).toFixed(2)),
            cgst_amount: new Prisma.Decimal((taxLine?.cgst_amount ?? 0).toFixed(2)),
            sgst_amount: new Prisma.Decimal((taxLine?.sgst_amount ?? 0).toFixed(2)),
            igst_amount: new Prisma.Decimal((taxLine?.igst_amount ?? 0).toFixed(2)),
            tax_amount: new Prisma.Decimal((taxLine?.tax_amount ?? 0).toFixed(2)),
          };
        }),
      });

      // ── Step 10: Decrement inventory ─────────────────────────────────────
      for (const item of input.line_items) {
        await tx.productVariant.update({
          where: { id: item.variant_id },
          data: { inventory_quantity: { decrement: item.quantity } },
        });
      }

      // ── Step 11: Record discount usage (atomic with order) ───────────────
      if (discountId) {
        await this.discountsService.recordUsageInTx(
          tx,
          tenantId,
          discountId,
          order.id,
          customer.id,
          Number(discountDecimal),
        );
      }

      this.logger.log(
        { orderId: order.id, orderNumber, storeId, discountId },
        'Storefront: order placed',
      );

      return {
        order_id: order.id,
        order_number: order.order_number,
        total: total.toFixed(2),
        payment_method: input.payment_method,
        client_secret: null,
      };
    });
  }

  // ── Order tracking ────────────────────────────────────────────────────────

  async trackOrder(
    storeHandle: string,
    orderNumber: string,
    email: string,
  ): Promise<PublicTrackingDto> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const order = await tx.order.findFirst({
        where: {
          store_id: storeId,
          order_number: Number(orderNumber),
          email,
        },
        include: {
          line_items: {
            select: {
              title: true,
              quantity: true,
              price: true,
              variant_title: true,
            },
          },
          fulfillments: {
            include: { items: true },
            orderBy: { created_at: 'asc' },
          },
        },
      });

      if (!order) {
        throw new AppException('NOT_FOUND', 'Order not found');
      }

      const shippingAddress = [
        order.shipping_address1,
        order.shipping_city,
        order.shipping_country_code,
      ]
        .filter(Boolean)
        .join(', ') || null;

      return {
        order_number: order.order_number,
        status: order.status,
        payment_method: order.payment_method,
        total: order.total.toFixed(2),
        currency: order.currency,
        created_at: order.created_at.toISOString(),
        shipping_name: order.shipping_name,
        shipping_address: shippingAddress,
        line_items: order.line_items.map((li) => ({
          title: li.title,
          variant_title: li.variant_title,
          quantity: li.quantity,
          price: li.price.toFixed(2),
        })),
        fulfillments: order.fulfillments.map((f) => ({
          id: f.id,
          status: f.status,
          tracking_company: f.tracking_company,
          tracking_number: f.tracking_number,
          tracking_url: f.tracking_url,
          shipped_at: f.shipped_at?.toISOString() ?? null,
          delivered_at: f.delivered_at?.toISOString() ?? null,
          estimated_delivery_date: f.estimated_delivery_date?.toISOString() ?? null,
        })),
      };
    });
  }

  // ── Public order lookup ──────────────────────────────────────────────────

  async getPublicOrder(storeHandle: string, orderId: string): Promise<PublicOrderDto> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, store_id: storeId },
        include: { line_items: true },
      });

      if (!order) {
        throw new AppException('NOT_FOUND', 'Order not found');
      }

      return {
        id: order.id,
        order_number: order.order_number,
        status: order.status,
        payment_method: order.payment_method,
        total: order.total.toFixed(2),
        currency: order.currency,
        shipping_name: order.shipping_name,
        shipping_address1: order.shipping_address1,
        shipping_city: order.shipping_city,
        shipping_country_code: order.shipping_country_code,
        created_at: order.created_at.toISOString(),
        line_items: order.line_items.map((li) => ({
          title: li.title,
          variant_title: li.variant_title,
          quantity: li.quantity,
          price: li.price.toFixed(2),
          image_url: li.image_url,
        })),
      };
    });
  }

  // ── Storefront discount endpoints ────────────────────────────────────────

  async validateDiscount(
    storeHandle: string,
    body: { code: string; line_items: Array<{ variant_id: string; quantity: number; price: number }>; customer_id?: string },
  ) {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);
    return this.discountsService.validateCode(
      tenantId,
      storeId,
      body.code,
      body.line_items,
      body.customer_id ?? null,
    );
  }

  async getAutoDiscounts(storeHandle: string): Promise<DiscountDto[]> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);
    return this.discountsService.getAutoDiscounts(tenantId, storeId);
  }

  // ── Storefront tax preview ────────────────────────────────────────────────

  async previewTax(
    handle: string,
    body: { customer_state_code: string; amount: number; tax_rate_id?: string },
  ) {
    const { storeId, tenantId } = await this.findStoreByHandle(handle);
    return this.taxService.previewTax(tenantId, storeId, {
      customer_state_code: body.customer_state_code,
      amount: body.amount,
      tax_rate_id: body.tax_rate_id,
    });
  }

  // ── Private helpers ──────────────────────────────────────────────────────

  private toProductListItemDto(p: ProductListPayload): StorefrontProductListItemDto {
    const prices = p.variants.map((v) => parseFloat(v.price.toString()));
    const minPrice = prices.length > 0 ? Math.min(...prices).toFixed(2) : '0.00';
    const maxPrice = prices.length > 0 ? Math.max(...prices).toFixed(2) : '0.00';

    return {
      id: p.id,
      name: p.title,
      handle: p.handle,
      description: p.description,
      price_range: { min: minPrice, max: maxPrice },
      media: p.media.map((m) => ({ url: m.url })),
      variants_count: p.variants.length,
    };
  }

  private toProductDetailDto(p: ProductDetailPayload): StorefrontProductDetailDto {
    return {
      id: p.id,
      name: p.title,
      handle: p.handle,
      description: p.description,
      options: p.options.map((o) => ({
        name: o.name,
        values: o.values.map((v) => v.value),
      })),
      variants: p.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        price: v.price.toString(),
        compare_at_price: v.compare_at_price?.toString() ?? null,
        options: {
          option1: v.option1_value?.value ?? null,
          option2: v.option2_value?.value ?? null,
          option3: v.option3_value?.value ?? null,
        },
        inventory_quantity: v.inventory_quantity,
        track_inventory: v.track_inventory,
        continue_selling_when_out: v.continue_selling_when_out,
      })),
      media: p.media.map((m) => ({ url: m.url, alt: m.alt })),
    };
  }

  private toCollectionDto(
    c: {
      id: string;
      title: string;
      handle: string;
      description: string | null;
      image_url: string | null;
      published_at: Date | null;
      _count: { products: number };
    },
  ): StorefrontCollectionDto {
    return {
      id: c.id,
      name: c.title,
      handle: c.handle,
      description: c.description,
      image_url: c.image_url,
      products_count: c._count.products,
    };
  }
}
