import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { ThemeController } from './theme.controller.js';
import { ThemeService } from './theme.service.js';

@Module({
  controllers: [ThemeController],
  providers: [ThemeService, TenantGuard],
  exports: [ThemeService],
})
export class ThemeModule {}
