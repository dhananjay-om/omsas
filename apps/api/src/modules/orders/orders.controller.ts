import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import {
  AddOrderNoteDto,
  CreateOrderDto,
  ListOrdersQueryDto,
  TransitionOrderDto,
  UpdateOrderDto,
} from './dto/index.js';
import { OrdersService } from './orders.service.js';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/orders', version: '1' })
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List orders for a store' })
  list(@Param('storeId') storeId: string, @Query() query: ListOrdersQueryDto) {
    const tenantId = this.ctx.requireTenant();
    return this.ordersService.list(tenantId, storeId, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create an order' })
  create(@Param('storeId') storeId: string, @Body() body: CreateOrderDto) {
    const tenantId = this.ctx.requireTenant();
    const userId = this.ctx.requireUser();
    return this.ordersService.create(tenantId, storeId, userId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an order by ID' })
  findOne(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.ordersService.findOne(tenantId, storeId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update mutable order fields' })
  update(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdateOrderDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.ordersService.update(tenantId, storeId, id, body);
  }

  @Post(':id/authorize')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authorize an order (pending → authorized)' })
  authorize(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    const userId = this.ctx.requireUser();
    return this.ordersService.transition(tenantId, storeId, id, userId, OrderStatus.authorized);
  }

  @Post(':id/capture')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Capture payment for an order (authorized → paid)' })
  capture(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    const userId = this.ctx.requireUser();
    return this.ordersService.transition(tenantId, storeId, id, userId, OrderStatus.paid);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel an order' })
  cancel(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: TransitionOrderDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    const userId = this.ctx.requireUser();
    return this.ordersService.transition(
      tenantId,
      storeId,
      id,
      userId,
      OrderStatus.cancelled,
      body.reason,
    );
  }

  @Post(':id/mark-fulfilled')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark an order as fulfilled (paid → fulfilled)' })
  markFulfilled(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    const userId = this.ctx.requireUser();
    return this.ordersService.transition(tenantId, storeId, id, userId, OrderStatus.fulfilled);
  }

  @Post(':id/mark-delivered')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark an order as delivered (fulfilled → delivered)' })
  markDelivered(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    const userId = this.ctx.requireUser();
    return this.ordersService.transition(tenantId, storeId, id, userId, OrderStatus.delivered);
  }

  @Post(':id/refund')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refund an order' })
  refund(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: TransitionOrderDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    const userId = this.ctx.requireUser();
    return this.ordersService.transition(
      tenantId,
      storeId,
      id,
      userId,
      OrderStatus.refunded,
      body.reason,
    );
  }

  @Post(':id/notes')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a note to an order' })
  addNote(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: AddOrderNoteDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    const userId = this.ctx.requireUser();
    return this.ordersService.addNote(tenantId, storeId, id, userId, body);
  }
}
