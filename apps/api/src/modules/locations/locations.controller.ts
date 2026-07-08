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

import { CreateLocationDto, UpdateLocationDto } from './dto/index.js';
import { LocationsService } from './locations.service.js';

@ApiTags('inventory')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/locations', version: '1' })
export class LocationsController {
  constructor(
    private readonly locationsService: LocationsService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List locations for a store' })
  list(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.locationsService.list(tenantId, storeId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a location' })
  create(@Param('storeId') storeId: string, @Body() body: CreateLocationDto) {
    const tenantId = this.ctx.requireTenant();
    return this.locationsService.create(tenantId, storeId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a location by ID' })
  findOne(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.locationsService.findOne(tenantId, storeId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a location' })
  update(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdateLocationDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.locationsService.update(tenantId, storeId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a location' })
  async remove(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    await this.locationsService.remove(tenantId, storeId, id);
  }

  @Get(':id/inventory')
  @ApiOperation({ summary: 'Get current inventory levels at a location' })
  getInventoryByLocation(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.locationsService.getInventoryByLocation(tenantId, storeId, id);
  }
}
