import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';

@Module({
  controllers: [ReportsController],
  providers: [ReportsService, TenantGuard],
  exports: [ReportsService],
})
export class ReportsModule {}
