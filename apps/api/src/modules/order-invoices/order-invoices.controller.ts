import {
  Controller,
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

import { OrderInvoicesService } from './order-invoices.service.js';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/orders/:orderId/invoices', version: '1' })
export class OrderInvoicesController {
  constructor(
    private readonly orderInvoicesService: OrderInvoicesService,
    private readonly ctx: TenantContext,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Generate an invoice for an order' })
  generate(
    @Param('storeId') storeId: string,
    @Param('orderId') orderId: string,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.orderInvoicesService.generate(tenantId, storeId, orderId);
  }

  @Get()
  @ApiOperation({ summary: 'List invoices for an order' })
  listByOrder(@Param('orderId') orderId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.orderInvoicesService.listByOrder(tenantId, orderId);
  }

  @Post(':id/void')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Void an invoice' })
  void_(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.orderInvoicesService.void_(tenantId, id);
  }

  @Get(':id/html')
  @ApiOperation({ summary: 'Get invoice as rendered HTML' })
  getInvoiceHtml(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.orderInvoicesService.getInvoiceHtml(tenantId, id);
  }
}
