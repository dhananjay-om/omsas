import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { ThemeSettingsController } from './theme-settings.controller.js';
import { ThemeSettingsService } from './theme-settings.service.js';

@Module({
  controllers: [ThemeSettingsController],
  providers: [ThemeSettingsService, TenantGuard],
  exports: [ThemeSettingsService],
})
export class ThemeSettingsModule {}
