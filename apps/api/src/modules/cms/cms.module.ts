import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { BlogPostsController, PagesController } from './cms.controller.js';
import { CmsService } from './cms.service.js';

@Module({
  controllers: [PagesController, BlogPostsController],
  providers: [CmsService, TenantGuard],
  exports: [CmsService],
})
export class CmsModule {}
