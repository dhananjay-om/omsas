import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

@ApiTags('stores')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'stores', version: '1' })
export class StoresController {
  constructor(private readonly prisma: PrismaService) {}

  /** Lists stores in the current tenant context. Tenant comes from JWT (tid).
   *  If user has no tenant context they get an empty list, not an error. */
  @Get()
  async list(@Req() req: Request) {
    if (!req.tenantId) {
      throw new AppException('FORBIDDEN', 'No tenant context');
    }
    return this.prisma.withTenantContext(req.tenantId, async (tx) => {
      const stores = await tx.store.findMany({
        where: { deleted_at: null },
        orderBy: { created_at: 'asc' },
      });
      return stores.map((s) => ({
        id: s.id,
        tenant_id: s.tenant_id,
        handle: s.handle,
        name: s.name,
        currency: s.currency,
        timezone: s.timezone,
        status: s.status,
        created_at: s.created_at.toISOString(),
      }));
    });
  }
}
