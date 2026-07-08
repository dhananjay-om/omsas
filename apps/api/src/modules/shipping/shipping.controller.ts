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

import {
  CalculateShippingDto,
  CreateShippingRateDto,
  CreateShippingZoneDto,
  UpdateShippingRateDto,
  UpdateShippingZoneDto,
} from './dto/index.js';
import { ShippingService } from './shipping.service.js';

@ApiTags('shipping')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/shipping', version: '1' })
export class ShippingController {
  constructor(
    private readonly shippingService: ShippingService,
    private readonly ctx: TenantContext,
  ) {}

  // ---- Shipping Zones ----

  @Get('zones')
  @ApiOperation({ summary: 'List all shipping zones for a store' })
  listZones(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.shippingService.listZones(tenantId, storeId);
  }

  @Post('zones')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a shipping zone' })
  createZone(@Param('storeId') storeId: string, @Body() body: CreateShippingZoneDto) {
    const tenantId = this.ctx.requireTenant();
    return this.shippingService.createZone(tenantId, storeId, body);
  }

  @Patch('zones/:zoneId')
  @ApiOperation({ summary: 'Update a shipping zone' })
  updateZone(
    @Param('storeId') storeId: string,
    @Param('zoneId') zoneId: string,
    @Body() body: UpdateShippingZoneDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.shippingService.updateZone(tenantId, storeId, zoneId, body);
  }

  @Delete('zones/:zoneId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a shipping zone (cascades to its rates)' })
  deleteZone(@Param('storeId') storeId: string, @Param('zoneId') zoneId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.shippingService.deleteZone(tenantId, storeId, zoneId);
  }

  // ---- Shipping Rates ----

  @Get('zones/:zoneId/rates')
  @ApiOperation({ summary: 'List all rates for a shipping zone' })
  listRates(@Param('storeId') storeId: string, @Param('zoneId') zoneId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.shippingService.listRates(tenantId, storeId, zoneId);
  }

  @Post('zones/:zoneId/rates')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a shipping rate in a zone' })
  createRate(
    @Param('storeId') storeId: string,
    @Param('zoneId') zoneId: string,
    @Body() body: CreateShippingRateDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.shippingService.createRate(tenantId, storeId, zoneId, body);
  }

  @Patch('zones/:zoneId/rates/:rateId')
  @ApiOperation({ summary: 'Update a shipping rate' })
  updateRate(
    @Param('storeId') storeId: string,
    @Param('zoneId') zoneId: string,
    @Param('rateId') rateId: string,
    @Body() body: UpdateShippingRateDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.shippingService.updateRate(tenantId, storeId, zoneId, rateId, body);
  }

  @Delete('zones/:zoneId/rates/:rateId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a shipping rate' })
  deleteRate(
    @Param('storeId') storeId: string,
    @Param('zoneId') zoneId: string,
    @Param('rateId') rateId: string,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.shippingService.deleteRate(tenantId, storeId, zoneId, rateId);
  }

  // ---- Rate Calculation ----

  @Post('calculate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Calculate available shipping rates for a cart/order' })
  calculate(@Param('storeId') storeId: string, @Body() body: CalculateShippingDto) {
    const tenantId = this.ctx.requireTenant();
    return this.shippingService.calculate(tenantId, storeId, body);
  }
}
