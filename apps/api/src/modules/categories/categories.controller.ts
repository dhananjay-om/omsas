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

import { CategoriesService } from './categories.service.js';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/index.js';

@ApiTags('catalog')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/categories', version: '1' })
export class CategoriesController {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List categories for a store' })
  list(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.categoriesService.list(tenantId, storeId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a category in a store' })
  create(@Param('storeId') storeId: string, @Body() body: CreateCategoryDto) {
    const tenantId = this.ctx.requireTenant();
    return this.categoriesService.create(tenantId, storeId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a category by ID' })
  findOne(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.categoriesService.findOne(tenantId, storeId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a category' })
  update(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdateCategoryDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.categoriesService.update(tenantId, storeId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a category and its direct children' })
  async remove(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    await this.categoriesService.remove(tenantId, storeId, id);
  }
}
