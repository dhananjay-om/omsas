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
  CreateDiscountCodeDto,
  UpdateDiscountCodeDto,
  ValidateDiscountDto,
} from './dto/index.js';
import { DiscountCodesService } from './discount-codes.service.js';

@ApiTags('discount-codes')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/discount-codes', version: '1' })
export class DiscountCodesController {
  constructor(
    private readonly discountCodesService: DiscountCodesService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List discount codes for a store' })
  list(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.discountCodesService.list(tenantId, storeId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a discount code' })
  create(@Param('storeId') storeId: string, @Body() body: CreateDiscountCodeDto) {
    const tenantId = this.ctx.requireTenant();
    return this.discountCodesService.create(tenantId, storeId, body);
  }

  @Post('validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Validate a discount code against an order total' })
  validate(@Param('storeId') storeId: string, @Body() body: ValidateDiscountDto) {
    const tenantId = this.ctx.requireTenant();
    return this.discountCodesService.validate(tenantId, storeId, body.code, body.order_total);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a discount code by ID' })
  findOne(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.discountCodesService.findOne(tenantId, storeId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a discount code' })
  update(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdateDiscountCodeDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.discountCodesService.update(tenantId, storeId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a discount code' })
  async remove(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    await this.discountCodesService.remove(tenantId, storeId, id);
  }
}
