import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { FulfillmentsController } from './fulfillments.controller.js';
import { FulfillmentsService } from './fulfillments.service.js';

@Module({
  controllers: [FulfillmentsController],
  providers: [FulfillmentsService, TenantGuard],
  exports: [FulfillmentsService],
})
export class FulfillmentsModule {}
