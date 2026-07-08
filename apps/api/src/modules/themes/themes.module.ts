import { Module } from '@nestjs/common';

import { SuperAdminGuard } from '../admin/super-admin.guard.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { ThemesAdminController } from './themes-admin.controller.js';
import { ThemesPublicController, StoreThemesController } from './themes.controller.js';
import { ThemesService } from './themes.service.js';

@Module({
  controllers: [ThemesPublicController, StoreThemesController, ThemesAdminController],
  providers: [ThemesService, TenantGuard, SuperAdminGuard],
  exports: [ThemesService],
})
export class ThemesModule {}
