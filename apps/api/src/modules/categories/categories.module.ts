import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';

@Module({
  controllers: [CategoriesController],
  providers: [CategoriesService, TenantGuard],
  exports: [CategoriesService],
})
export class CategoriesModule {}
