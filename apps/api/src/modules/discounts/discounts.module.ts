import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { DiscountsController } from './discounts.controller.js';
import { DiscountsService } from './discounts.service.js';

@Module({
  controllers: [DiscountsController],
  providers: [DiscountsService, TenantGuard],
  exports: [DiscountsService],
})
export class DiscountsModule {}
