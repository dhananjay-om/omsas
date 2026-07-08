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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { CollectionsService } from './collections.service.js';
import { AddProductToCollectionDto, CreateCollectionDto, UpdateCollectionDto } from './dto/index.js';

@ApiTags('catalog')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/collections', version: '1' })
export class CollectionsController {
  constructor(
    private readonly collectionsService: CollectionsService,
    private readonly ctx: TenantContext,
  ) {}

  // ── Collection CRUD ──────────────────────────────────────────────────────

  @Get()
  @ApiOperation({ summary: 'List all collections in a store' })
  list(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.collectionsService.list(tenantId, storeId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new collection in a store' })
  create(@Param('storeId') storeId: string, @Body() body: CreateCollectionDto) {
    const tenantId = this.ctx.requireTenant();
    return this.collectionsService.create(tenantId, storeId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a collection by ID (includes up to 50 products)' })
  findOne(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.collectionsService.findOne(tenantId, storeId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a collection' })
  update(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdateCollectionDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.collectionsService.update(tenantId, storeId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a collection' })
  async remove(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    await this.collectionsService.remove(tenantId, storeId, id);
  }

  // ── Product membership ───────────────────────────────────────────────────

  @Get(':id/products')
  @ApiOperation({ summary: 'List products in a collection (ordered by position)' })
  listProducts(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.collectionsService.listProducts(tenantId, storeId, id);
  }

  @Post(':id/products/:productId')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a product to a collection' })
  async addProduct(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Param('productId') productId: string,
    @Body() body: AddProductToCollectionDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    await this.collectionsService.addProduct(tenantId, storeId, id, productId, body);
  }

  @Delete(':id/products/:productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a product from a collection' })
  async removeProduct(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Param('productId') productId: string,
  ) {
    const tenantId = this.ctx.requireTenant();
    await this.collectionsService.removeProduct(tenantId, id, productId);
  }
}
