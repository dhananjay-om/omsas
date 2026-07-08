import {
  Body,
  Controller,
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

import { CreateFulfillmentDto, MarkShippedDto, UpdateFulfillmentDto } from './dto/index.js';
import { FulfillmentsService } from './fulfillments.service.js';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/orders/:orderId/fulfillments', version: '1' })
export class FulfillmentsController {
  constructor(
    private readonly fulfillmentsService: FulfillmentsService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List fulfillments for an order' })
  listByOrder(@Param('orderId') orderId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.fulfillmentsService.listByOrder(tenantId, orderId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a fulfillment for an order' })
  create(
    @Param('storeId') storeId: string,
    @Param('orderId') orderId: string,
    @Body() body: CreateFulfillmentDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.fulfillmentsService.create(tenantId, storeId, orderId, body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a fulfillment (tracking, status, notes)' })
  update(@Param('id') id: string, @Body() body: UpdateFulfillmentDto) {
    const tenantId = this.ctx.requireTenant();
    return this.fulfillmentsService.update(tenantId, id, body);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a fulfillment and reverse fulfilled quantities' })
  cancel(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.fulfillmentsService.cancel(tenantId, id);
  }

  @Post(':id/mark-shipped')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a fulfillment as shipped and update order status' })
  markShipped(@Param('id') id: string, @Body() body: MarkShippedDto) {
    const tenantId = this.ctx.requireTenant();
    return this.fulfillmentsService.markShipped(tenantId, id, body);
  }

  @Post(':id/mark-delivered')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a fulfillment as delivered and update order status' })
  markDelivered(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.fulfillmentsService.markDelivered(tenantId, id);
  }
}
