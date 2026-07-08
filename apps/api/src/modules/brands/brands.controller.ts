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

import { BrandsService } from './brands.service.js';
import { CreateBrandDto, UpdateBrandDto } from './dto/index.js';

@ApiTags('catalog')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/brands', version: '1' })
export class BrandsController {
  constructor(
    private readonly brandsService: BrandsService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List brands for a store' })
  list(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.brandsService.list(tenantId, storeId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a brand in a store' })
  create(@Param('storeId') storeId: string, @Body() body: CreateBrandDto) {
    const tenantId = this.ctx.requireTenant();
    return this.brandsService.create(tenantId, storeId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a brand by ID' })
  findOne(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.brandsService.findOne(tenantId, storeId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a brand' })
  update(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdateBrandDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.brandsService.update(tenantId, storeId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a brand' })
  async remove(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    await this.brandsService.remove(tenantId, storeId, id);
  }
}
