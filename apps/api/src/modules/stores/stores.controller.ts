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

import { CreateStoreDto, UpdateStoreDto } from './dto/index.js';
import { StoresService } from './stores.service.js';

@ApiTags('stores')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores', version: '1' })
export class StoresController {
  constructor(
    private readonly storesService: StoresService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all stores for the current tenant' })
  list() {
    const tenantId = this.ctx.requireTenant();
    return this.storesService.list(tenantId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new store' })
  create(@Body() body: CreateStoreDto) {
    const tenantId = this.ctx.requireTenant();
    const userId = this.ctx.requireUser();
    return this.storesService.create(tenantId, userId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a store by ID' })
  findOne(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.storesService.findOne(tenantId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a store' })
  update(@Param('id') id: string, @Body() body: UpdateStoreDto) {
    const tenantId = this.ctx.requireTenant();
    return this.storesService.update(tenantId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a store' })
  async remove(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    await this.storesService.remove(tenantId, id);
  }
}
