import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { AdjustInventoryDto, ListMovementsQueryDto } from './dto/index.js';
import { InventoryService } from './inventory.service.js';

@ApiTags('inventory')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/inventory', version: '1' })
export class InventoryController {
  constructor(
    private readonly inventoryService: InventoryService,
    private readonly ctx: TenantContext,
  ) {}

  @Get('variants/:variantId/stock')
  @ApiOperation({ summary: 'Get stock levels for a variant across all locations' })
  getVariantStock(
    @Param('storeId') storeId: string,
    @Param('variantId') variantId: string,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.inventoryService.getVariantStock(tenantId, storeId, variantId);
  }

  @Post('adjust')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Adjust inventory for a variant at a location' })
  adjust(@Param('storeId') storeId: string, @Body() body: AdjustInventoryDto) {
    const tenantId = this.ctx.requireTenant();
    const userId = this.ctx.requireUser();
    return this.inventoryService.adjust(tenantId, storeId, userId, body);
  }

  @Get('movements')
  @ApiOperation({ summary: 'List inventory movements for a store' })
  listMovements(
    @Param('storeId') storeId: string,
    @Query() query: ListMovementsQueryDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.inventoryService.listMovements(tenantId, storeId, query);
  }
}
