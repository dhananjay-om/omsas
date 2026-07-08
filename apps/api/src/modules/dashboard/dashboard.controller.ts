import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { DashboardService } from './dashboard.service.js';

@ApiTags('dashboard')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'dashboard', version: '1' })
export class DashboardController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly ctx: TenantContext,
  ) {}

  @Get('stats')
  @ApiOperation({ summary: 'Aggregate KPI stats for the dashboard' })
  async getStats() {
    const tenantId = this.ctx.requireTenant();
    return this.dashboardService.getStats(tenantId);
  }
}
