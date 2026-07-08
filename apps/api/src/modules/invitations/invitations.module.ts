import { Module } from '@nestjs/common';

import { InfrastructureModule } from '../../infrastructure/infrastructure.module.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { InvitationsController } from './invitations.controller.js';
import { InvitationsService } from './invitations.service.js';

@Module({
  imports: [InfrastructureModule],
  controllers: [InvitationsController],
  providers: [InvitationsService, TenantGuard],
})
export class InvitationsModule {}
