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
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { Public } from '../auth/jwt-auth.guard.js';
import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { CreateTaxRateDto, PreviewTaxDto, UpdateTaxConfigDto, UpdateTaxRateDto } from './dto/index.js';
import { TaxService } from './tax.service.js';

// Public endpoint — no tenant required (reference data)
@ApiTags('tax')
@Public()
@Controller({ path: 'tax', version: '1' })
export class TaxReferenceController {
  constructor(private readonly taxService: TaxService) {}

  @Get('states')
  @ApiOperation({ summary: 'List all Indian states/UTs (reference data)' })
  listStates() {
    return this.taxService.listStates();
  }
}

@ApiTags('tax')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/tax', version: '1' })
export class TaxController {
  constructor(
    private readonly taxService: TaxService,
    private readonly ctx: TenantContext,
  ) {}

  // ── Config ─────────────────────────────────────────────────────────────────

  @Get('config')
  @ApiOperation({ summary: 'Get GST config for a store' })
  getConfig(@Param('storeId') storeId: string) {
    return this.taxService.getConfig(this.ctx.requireTenant(), storeId);
  }

  @Put('config')
  @ApiOperation({ summary: 'Create or update GST config for a store' })
  upsertConfig(@Param('storeId') storeId: string, @Body() dto: UpdateTaxConfigDto) {
    return this.taxService.upsertConfig(this.ctx.requireTenant(), storeId, dto);
  }

  // ── Tax Rates ──────────────────────────────────────────────────────────────

  @Get('rates')
  @ApiOperation({ summary: 'List GST rates for a store' })
  listRates(@Param('storeId') storeId: string) {
    return this.taxService.listRates(this.ctx.requireTenant(), storeId);
  }

  @Post('rates')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a GST rate for a store' })
  createRate(@Param('storeId') storeId: string, @Body() dto: CreateTaxRateDto) {
    return this.taxService.createRate(this.ctx.requireTenant(), storeId, dto);
  }

  @Patch('rates/:rateId')
  @ApiOperation({ summary: 'Update a GST rate' })
  updateRate(
    @Param('storeId') storeId: string,
    @Param('rateId') rateId: string,
    @Body() dto: UpdateTaxRateDto,
  ) {
    return this.taxService.updateRate(this.ctx.requireTenant(), storeId, rateId, dto);
  }

  @Delete('rates/:rateId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a GST rate' })
  deleteRate(@Param('storeId') storeId: string, @Param('rateId') rateId: string) {
    return this.taxService.deleteRate(this.ctx.requireTenant(), storeId, rateId);
  }

  // ── Preview ────────────────────────────────────────────────────────────────

  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Preview GST breakdown for a given amount' })
  previewTax(@Param('storeId') storeId: string, @Body() dto: PreviewTaxDto) {
    return this.taxService.previewTax(this.ctx.requireTenant(), storeId, dto);
  }
}
