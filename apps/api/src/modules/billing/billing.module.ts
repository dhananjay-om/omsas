import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';
import { SuperAdminGuard } from '../admin/super-admin.guard.js';

import { BillingController, BillingPlansController } from './billing.controller.js';
import { BillingScheduler } from './billing.scheduler.js';
import { BillingService } from './billing.service.js';
import { SubscriptionGuard } from './subscription.guard.js';

@Module({
  controllers: [BillingPlansController, BillingController],
  providers: [BillingService, TenantGuard, SuperAdminGuard, SubscriptionGuard, BillingScheduler],
  exports: [BillingService, SubscriptionGuard],
})
export class BillingModule {}
