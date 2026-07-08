import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';
import { SuperAdminGuard } from '../admin/super-admin.guard.js';

import { AdminSupportController } from './admin-support.controller.js';
import { SupportController } from './support.controller.js';
import { SupportService } from './support.service.js';

@Module({
  controllers: [SupportController, AdminSupportController],
  providers: [SupportService, TenantGuard, SuperAdminGuard],
  exports: [SupportService],
})
export class SupportModule {}
