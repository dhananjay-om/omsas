import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  VERSION_NEUTRAL,
  BadRequestException,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { Public } from '../auth/jwt-auth.guard.js';

import {
  CheckoutBodyDto,
  ListStorefrontBlogPostsQueryDto,
  ListStorefrontProductsQueryDto,
  StorefrontValidateDiscountDto,
} from './dto/index.js';
import { StorefrontService } from './storefront.service.js';

/**
 * Public headless storefront API.
 *
 * All endpoints are unauthenticated (`@Public()` skips `JwtAuthGuard`).
 * Stores are identified by their URL handle (slug); the first step in every
 * handler is resolving the store, which yields `tenantId` + `storeId` for
 * subsequent scoped queries.
 *
 * Base URL (with global prefix): `/api/storefront/v1/:storeHandle/...`
 */
@ApiTags('storefront')
@Public()
@Controller({ path: 'storefront/v1', version: VERSION_NEUTRAL })
export class StorefrontController {
  constructor(private readonly storefrontService: StorefrontService) {}

  // ── Domain resolution ─────────────────────────────────────────────────────

  @Get('resolve-domain')
  @ApiOperation({
    summary: 'Resolve a custom domain to its store handle',
    description: 'Used by the storefront middleware to map a custom domain to the correct store.',
  })
  resolveDomain(@Query('domain') domain: string) {
    if (!domain) throw new BadRequestException('domain query param is required');
    return this.storefrontService.findStoreHandleByDomain(domain);
  }

  // ── Products ─────────────────────────────────────────────────────────────

  @Get(':storeHandle/products')
  @ApiOperation({
    summary: 'List active products for a store',
    description:
      'Returns paginated active products. Optionally filtered by `collection_handle`.',
  })
  listProducts(
    @Param('storeHandle') storeHandle: string,
    @Query() query: ListStorefrontProductsQueryDto,
  ) {
    return this.storefrontService.listProducts(storeHandle, query);
  }

  @Get(':storeHandle/products/:productHandle')
  @ApiOperation({
    summary: 'Get a single active product by handle',
    description:
      'Returns full product detail including options, in-stock variants, and media.',
  })
  findProduct(
    @Param('storeHandle') storeHandle: string,
    @Param('productHandle') productHandle: string,
  ) {
    return this.storefrontService.findProduct(storeHandle, productHandle);
  }

  // ── Collections ──────────────────────────────────────────────────────────

  @Get(':storeHandle/collections')
  @ApiOperation({
    summary: 'List published collections for a store',
  })
  listCollections(@Param('storeHandle') storeHandle: string) {
    return this.storefrontService.listCollections(storeHandle);
  }

  @Get(':storeHandle/collections/:collectionHandle/products')
  @ApiOperation({
    summary: 'List active products in a collection',
    description: 'Returns paginated active products belonging to the given collection handle.',
  })
  listCollectionProducts(
    @Param('storeHandle') storeHandle: string,
    @Param('collectionHandle') collectionHandle: string,
    @Query() query: ListStorefrontProductsQueryDto,
  ) {
    return this.storefrontService.listCollectionProducts(storeHandle, collectionHandle, query);
  }

  // ── Pages ────────────────────────────────────────────────────────────────

  @Get(':storeHandle/pages')
  @ApiOperation({
    summary: 'List published pages for a store',
  })
  listPages(@Param('storeHandle') storeHandle: string) {
    return this.storefrontService.listPages(storeHandle);
  }

  // ── Menus ────────────────────────────────────────────────────────────────

  @Public()
  @Get(':storeHandle/menus/:menuHandle')
  @ApiOperation({ summary: 'Get a published menu by handle (public)' })
  getMenu(
    @Param('storeHandle') storeHandle: string,
    @Param('menuHandle') menuHandle: string,
  ) {
    return this.storefrontService.getMenuByHandle(storeHandle, menuHandle);
  }

  // ── Blog Posts ───────────────────────────────────────────────────────────

  @Get(':storeHandle/blog-posts')
  @ApiOperation({
    summary: 'List published blog posts for a store',
    description: 'Returns paginated published blog posts, sorted newest first.',
  })
  listBlogPosts(
    @Param('storeHandle') storeHandle: string,
    @Query() query: ListStorefrontBlogPostsQueryDto,
  ) {
    return this.storefrontService.listBlogPosts(storeHandle, query);
  }

  // ── Active theme ─────────────────────────────────────────────────────────

  @Get(':storeHandle/theme')
  @ApiOperation({
    summary: 'Get active theme for a storefront',
    description:
      'Returns the active theme slug, name, and published customizations. Returns null if no active theme is configured.',
  })
  getTheme(@Param('storeHandle') storeHandle: string) {
    return this.storefrontService.getStoreTheme(storeHandle);
  }

  @Get(':storeHandle/theme-config')
  @ApiOperation({
    summary: 'Get full published theme config for a storefront',
    description:
      'Returns theme slug, name, published settings, sections config, custom CSS, and active banners. Returns null if no active theme is configured.',
  })
  getThemeConfig(@Param('storeHandle') storeHandle: string) {
    return this.storefrontService.getThemeConfig(storeHandle);
  }

  // ── Shipping rates ────────────────────────────────────────────────────────

  @Public()
  @Get(':storeHandle/shipping-rates')
  @ApiOperation({
    summary: 'List shipping rates for a store destination',
    description:
      'Returns active shipping rates applicable to the given country code. ' +
      'Falls back to a free standard rate when no matching zones are configured.',
  })
  listShippingRates(
    @Param('storeHandle') storeHandle: string,
    @Query('country') country: string,
  ) {
    return this.storefrontService.listPublicShippingRates(storeHandle, country ?? '');
  }

  // ── Checkout ──────────────────────────────────────────────────────────────

  @Public()
  @Post(':storeHandle/checkout')
  @HttpCode(201)
  @ApiOperation({
    summary: 'Place a guest order (COD or card)',
    description:
      'Validates inventory, upserts customer, creates the order, decrements stock. ' +
      'COD orders are immediately confirmed; card orders remain pending (Stripe integration is future).',
  })
  checkout(
    @Param('storeHandle') storeHandle: string,
    @Body() body: CheckoutBodyDto,
  ) {
    return this.storefrontService.checkout(storeHandle, body);
  }

  // ── Order status ──────────────────────────────────────────────────────────

  @Public()
  @Get(':storeHandle/orders/:orderId')
  @ApiOperation({
    summary: 'Get public order status by ID',
    description: 'Returns order details and line items for post-checkout confirmation.',
  })
  getOrder(
    @Param('storeHandle') storeHandle: string,
    @Param('orderId') orderId: string,
  ) {
    return this.storefrontService.getPublicOrder(storeHandle, orderId);
  }

  // ── Discounts ─────────────────────────────────────────────────────────────

  @Public()
  @Post(':storeHandle/discounts/validate')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Validate a discount code against a cart',
    description:
      'Checks whether the discount code is valid and returns the computed savings for the provided line items.',
  })
  validateDiscount(
    @Param('storeHandle') storeHandle: string,
    @Body() body: StorefrontValidateDiscountDto,
  ) {
    return this.storefrontService.validateDiscount(storeHandle, body);
  }

  @Public()
  @Get(':storeHandle/discounts/automatic')
  @ApiOperation({
    summary: 'List active automatic discounts for a store',
    description:
      'Returns all automatic discounts that are currently active (within their start/end date window).',
  })
  getAutoDiscounts(@Param('storeHandle') storeHandle: string) {
    return this.storefrontService.getAutoDiscounts(storeHandle);
  }

  // ── Tax preview ───────────────────────────────────────────────────────────

  @Public()
  @Post(':storeHandle/tax/preview')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Preview GST tax breakdown for a cart amount',
    description:
      'Returns the CGST/SGST or IGST breakdown for a given amount and customer state. ' +
      'Useful for displaying tax at checkout before placing the order.',
  })
  previewTax(
    @Param('storeHandle') storeHandle: string,
    @Body() body: { customer_state_code: string; amount: number; tax_rate_id?: string },
  ) {
    return this.storefrontService.previewTax(storeHandle, body);
  }

  // ── Order tracking ────────────────────────────────────────────────────────

  @Public()
  @Get(':storeHandle/track')
  @ApiOperation({
    summary: 'Track an order by order number and email',
    description:
      'Returns order status, fulfillment tracking info, and line items. ' +
      'Requires the order number and the email address used at checkout.',
  })
  trackOrder(
    @Param('storeHandle') storeHandle: string,
    @Query('order') orderNumber: string,
    @Query('email') email: string,
  ) {
    return this.storefrontService.trackOrder(storeHandle, orderNumber, email);
  }
}
