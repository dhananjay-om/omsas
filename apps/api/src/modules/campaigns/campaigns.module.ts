import { Module } from '@nestjs/common';

import { InfrastructureModule } from '../../infrastructure/infrastructure.module.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { CampaignsController } from './campaigns.controller.js';
import { CampaignsService } from './campaigns.service.js';

@Module({
  imports: [InfrastructureModule],
  controllers: [CampaignsController],
  providers: [CampaignsService, TenantGuard],
  exports: [CampaignsService],
})
export class CampaignsModule {}
