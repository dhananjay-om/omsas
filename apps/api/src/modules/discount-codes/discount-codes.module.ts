import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { DiscountCodesController } from './discount-codes.controller.js';
import { DiscountCodesService } from './discount-codes.service.js';

@Module({
  controllers: [DiscountCodesController],
  providers: [DiscountCodesService, TenantGuard],
  exports: [DiscountCodesService],
})
export class DiscountCodesModule {}
