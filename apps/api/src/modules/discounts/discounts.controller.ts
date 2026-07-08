import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import {
  AddDiscountCollectionsDto,
  AddDiscountProductsDto,
  CreateDiscountDto,
  ListDiscountsQueryDto,
  UpdateDiscountDto,
} from './dto/index.js';
import { DiscountsService } from './discounts.service.js';

@ApiTags('discounts')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/discounts', version: '1' })
export class DiscountsController {
  constructor(
    private readonly discountsService: DiscountsService,
    private readonly ctx: TenantContext,
  ) {}

  // ── List ──────────────────────────────────────────────────────────────────

  @Get()
  @ApiOperation({ summary: 'List discounts for a store' })
  list(@Param('storeId') storeId: string, @Query() query: ListDiscountsQueryDto) {
    const tenantId = this.ctx.requireTenant();
    return this.discountsService.list(tenantId, storeId, query);
  }

  // ── Create ────────────────────────────────────────────────────────────────

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a discount' })
  create(@Param('storeId') storeId: string, @Body() body: CreateDiscountDto) {
    const tenantId = this.ctx.requireTenant();
    return this.discountsService.create(tenantId, storeId, body);
  }

  // ── Find one ──────────────────────────────────────────────────────────────

  @Get(':id')
  @ApiOperation({ summary: 'Get a discount by ID' })
  findOne(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.discountsService.findOne(tenantId, storeId, id);
  }

  // ── Update ────────────────────────────────────────────────────────────────

  @Patch(':id')
  @ApiOperation({ summary: 'Update a discount' })
  update(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdateDiscountDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.discountsService.update(tenantId, storeId, id, body);
  }

  // ── Delete ────────────────────────────────────────────────────────────────

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a discount' })
  async remove(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    await this.discountsService.remove(tenantId, storeId, id);
  }

  // ── Product associations ──────────────────────────────────────────────────

  @Post(':id/products')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add products to a discount' })
  async addProducts(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: AddDiscountProductsDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    await this.discountsService.addProducts(tenantId, storeId, id, body);
    return { message: 'Products added to discount' };
  }

  @Delete(':id/products/:productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a product from a discount' })
  async removeProduct(
    @Param('id') id: string,
    @Param('productId') productId: string,
  ) {
    const tenantId = this.ctx.requireTenant();
    await this.discountsService.removeProduct(tenantId, id, productId);
  }

  // ── Collection associations ───────────────────────────────────────────────

  @Post(':id/collections')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add collections to a discount' })
  async addCollections(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: AddDiscountCollectionsDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    await this.discountsService.addCollections(tenantId, storeId, id, body);
    return { message: 'Collections added to discount' };
  }

  @Delete(':id/collections/:collectionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a collection from a discount' })
  async removeCollection(
    @Param('id') id: string,
    @Param('collectionId') collectionId: string,
  ) {
    const tenantId = this.ctx.requireTenant();
    await this.discountsService.removeCollection(tenantId, id, collectionId);
  }
}
