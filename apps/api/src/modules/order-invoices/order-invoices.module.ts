import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { OrderInvoicesController } from './order-invoices.controller.js';
import { OrderInvoicesService } from './order-invoices.service.js';

@Module({
  controllers: [OrderInvoicesController],
  providers: [OrderInvoicesService, TenantGuard],
  exports: [OrderInvoicesService],
})
export class OrderInvoicesModule {}
