import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { CreateDomainDto } from './dto/index.js';
import { DomainsService } from './domains.service.js';

@ApiTags('stores')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/domains', version: '1' })
export class DomainsController {
  constructor(
    private readonly domainsService: DomainsService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List domains attached to a store' })
  list(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.domainsService.list(tenantId, storeId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a custom domain to a store' })
  create(@Param('storeId') storeId: string, @Body() body: CreateDomainDto) {
    const tenantId = this.ctx.requireTenant();
    return this.domainsService.create(tenantId, storeId, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a domain from a store' })
  async remove(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    await this.domainsService.remove(tenantId, storeId, id);
  }
}
