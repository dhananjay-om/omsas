import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { ReturnsController } from './returns.controller.js';
import { ReturnsService } from './returns.service.js';

@Module({
  controllers: [ReturnsController],
  providers: [ReturnsService, TenantGuard],
  exports: [ReturnsService],
})
export class ReturnsModule {}
