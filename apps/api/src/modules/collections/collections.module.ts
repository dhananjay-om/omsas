import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { CollectionsController } from './collections.controller.js';
import { CollectionsService } from './collections.service.js';

@Module({
  controllers: [CollectionsController],
  providers: [CollectionsService, TenantGuard],
  exports: [CollectionsService],
})
export class CollectionsModule {}
