import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { PrismaService } from '../../infrastructure/prisma.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

@ApiTags('tenants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'tenants', version: '1' })
export class TenantsController {
  constructor(private readonly prisma: PrismaService) {}

  /** All tenants the current user belongs to (across memberships).
   *  This deliberately bypasses RLS by querying memberships first, then
   *  loading each tenant in its own tenant context. */
  @Get()
  async listMine(@Req() req: Request) {
    const memberships = await this.prisma.tenantMembership.findMany({
      where: { user_id: req.userId! },
      include: { tenant: true },
      orderBy: { created_at: 'asc' },
    });
    return memberships
      .filter((m) => m.tenant.status !== 'archived' && !m.tenant.deleted_at)
      .map((m) => ({
        id: m.tenant.id,
        name: m.tenant.name,
        status: m.tenant.status,
        role: m.role,
        created_at: m.tenant.created_at.toISOString(),
      }));
  }
}
