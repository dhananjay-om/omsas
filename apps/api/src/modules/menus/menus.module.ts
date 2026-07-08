import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { MenusController } from './menus.controller.js';
import { MenusService } from './menus.service.js';

@Module({
  controllers: [MenusController],
  providers: [MenusService, TenantGuard],
  exports: [MenusService],
})
export class MenusModule {}
