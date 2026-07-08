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
  AddMediaDto,
  CreateOptionDto,
  CreateOptionValueDto,
  CreateProductDto,
  CreateVariantDto,
  ListProductsQueryDto,
  SetThumbnailDto,
  UpdateProductDto,
  UpdateVariantDto,
} from './dto/index.js';
import { ProductsService } from './products.service.js';

@ApiTags('catalog')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/products', version: '1' })
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    private readonly ctx: TenantContext,
  ) {}

  // ---- Products ----

  @Get()
  @ApiOperation({ summary: 'List products for a store' })
  list(@Param('storeId') storeId: string, @Query() query: ListProductsQueryDto) {
    const tenantId = this.ctx.requireTenant();
    return this.productsService.list(tenantId, storeId, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a product' })
  create(@Param('storeId') storeId: string, @Body() body: CreateProductDto) {
    const tenantId = this.ctx.requireTenant();
    return this.productsService.create(tenantId, storeId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a product by ID' })
  findOne(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.productsService.findOne(tenantId, storeId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a product' })
  update(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdateProductDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.productsService.update(tenantId, storeId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a product and its variants' })
  async remove(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    await this.productsService.remove(tenantId, storeId, id);
  }

  // ---- Options ----

  @Get(':id/options')
  @ApiOperation({ summary: 'List options for a product' })
  listOptions(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.productsService.listOptions(tenantId, id);
  }

  @Post(':id/options')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add an option to a product' })
  createOption(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: CreateOptionDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.productsService.createOption(tenantId, storeId, id, body);
  }

  @Delete(':id/options/:optionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a product option and its values' })
  async deleteOption(@Param('id') id: string, @Param('optionId') optionId: string) {
    const tenantId = this.ctx.requireTenant();
    await this.productsService.deleteOption(tenantId, id, optionId);
  }

  // ---- Option Values ----

  @Post(':id/options/:optionId/values')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a value to a product option' })
  createOptionValue(
    @Param('id') id: string,
    @Param('optionId') optionId: string,
    @Body() body: CreateOptionValueDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.productsService.createOptionValue(tenantId, id, optionId, body);
  }

  @Delete(':id/options/:optionId/values/:valueId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an option value' })
  async deleteOptionValue(
    @Param('id') id: string,
    @Param('optionId') optionId: string,
    @Param('valueId') valueId: string,
  ) {
    const tenantId = this.ctx.requireTenant();
    await this.productsService.deleteOptionValue(tenantId, id, optionId, valueId);
  }

  // ---- Variants ----

  @Get(':id/variants')
  @ApiOperation({ summary: 'List variants for a product' })
  listVariants(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.productsService.listVariants(tenantId, id);
  }

  @Post(':id/variants')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a variant for a product' })
  createVariant(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: CreateVariantDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.productsService.createVariant(tenantId, storeId, id, body);
  }

  @Patch(':id/variants/:variantId')
  @ApiOperation({ summary: 'Update a product variant' })
  updateVariant(
    @Param('id') id: string,
    @Param('variantId') variantId: string,
    @Body() body: UpdateVariantDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.productsService.updateVariant(tenantId, id, variantId, body);
  }

  @Delete(':id/variants/:variantId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a product variant' })
  async removeVariant(@Param('id') id: string, @Param('variantId') variantId: string) {
    const tenantId = this.ctx.requireTenant();
    await this.productsService.removeVariant(tenantId, id, variantId);
  }

  // ---- Media ----

  @Get(':id/media')
  @ApiOperation({ summary: 'List media for a product' })
  listMedia(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.productsService.listMedia(tenantId, id);
  }

  @Post(':id/media')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add media to a product' })
  addMedia(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: AddMediaDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.productsService.addMedia(tenantId, storeId, id, body);
  }

  @Delete(':id/media/:mediaId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a product media item' })
  async removeMedia(@Param('id') id: string, @Param('mediaId') mediaId: string) {
    const tenantId = this.ctx.requireTenant();
    await this.productsService.removeMedia(tenantId, id, mediaId);
  }

  @Patch(':id/media/thumbnail')
  @ApiOperation({ summary: 'Set a media item as thumbnail (position 0)' })
  setThumbnail(@Param('id') id: string, @Body() body: SetThumbnailDto) {
    const tenantId = this.ctx.requireTenant();
    return this.productsService.setThumbnail(tenantId, id, body.mediaId);
  }
}
