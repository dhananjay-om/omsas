import { Injectable } from '@nestjs/common';
import { Prisma, StoreStatus, TenantStatus } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';
import { TenantContext } from '../../tenancy/tenant-context.js';

interface ListTenantsOpts {
  search?: string;
  status?: TenantStatus;
  page?: number;
  limit?: number;
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContext,
  ) {}

  async listTenants(opts: ListTenantsOpts) {
    const page = Math.max(1, opts.page ?? 1);
    const limit = Math.min(100, Math.max(1, opts.limit ?? 25));
    const skip = (page - 1) * limit;

    const where: Prisma.TenantWhereInput = {
      deleted_at: null,
      ...(opts.search
        ? { name: { contains: opts.search, mode: Prisma.QueryMode.insensitive } }
        : {}),
      ...(opts.status ? { status: opts.status } : {}),
    };

    return this.prisma.withTenantContext(null, async (tx) => {
      const total = await tx.tenant.count({ where });
      const tenants = await tx.tenant.findMany({
        where,
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
        include: {
          _count: { select: { stores: true } },
        },
      });

      return {
        data: tenants.map((t) => ({
          id: t.id,
          name: t.name,
          status: t.status,
          billing_email: t.billing_email,
          stores_count: t._count.stores,
          created_at: t.created_at.toISOString(),
          updated_at: t.updated_at.toISOString(),
        })),
        meta: { total, page, limit },
      };
    });
  }

  async getTenant(tenantId: string) {
    return this.prisma.withTenantContext(null, async (tx) => {
      const tenant = await tx.tenant.findFirst({
        where: { id: tenantId, deleted_at: null },
        include: {
          memberships: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  full_name: true,
                  email_verified_at: true,
                  created_at: true,
                },
              },
            },
            orderBy: { created_at: 'asc' },
          },
          _count: { select: { stores: true } },
        },
      });

      if (!tenant) {
        throw new AppException('NOT_FOUND', 'Tenant not found');
      }

      return {
        id: tenant.id,
        name: tenant.name,
        status: tenant.status,
        billing_email: tenant.billing_email,
        stores_count: tenant._count.stores,
        memberships: tenant.memberships.map((m) => ({
          id: m.id,
          role: m.role,
          user: m.user,
          created_at: m.created_at.toISOString(),
        })),
        created_at: tenant.created_at.toISOString(),
        updated_at: tenant.updated_at.toISOString(),
      };
    });
  }

  async suspendTenant(tenantId: string, reason?: string) {
    const actorId = this.tenantContext.current()?.userId ?? null;

    return this.prisma.withTenantContext(null, async (tx) => {
      const tenant = await tx.tenant.findFirst({
        where: { id: tenantId, deleted_at: null },
      });

      if (!tenant) {
        throw new AppException('NOT_FOUND', 'Tenant not found');
      }
      if (tenant.status === TenantStatus.suspended) {
        throw new AppException('CONFLICT', 'Tenant is already suspended');
      }

      await tx.tenant.update({
        where: { id: tenantId },
        data: { status: TenantStatus.suspended },
      });

      // Suspend all non-terminal stores in the same transaction
      await tx.store.updateMany({
        where: {
          tenant_id: tenantId,
          deleted_at: null,
          status: {
            notIn: [StoreStatus.archived, StoreStatus.deleted],
          },
        },
        data: { status: StoreStatus.suspended },
      });

      await tx.auditLog.create({
        data: {
          tenant_id: null,
          actor_id: actorId,
          action: 'tenant.suspend',
          resource: 'tenant',
          resource_id: tenantId,
          metadata: reason ? { reason } : {},
        },
      });

      return { id: tenantId, status: TenantStatus.suspended };
    });
  }

  async activateTenant(tenantId: string) {
    const actorId = this.tenantContext.current()?.userId ?? null;

    return this.prisma.withTenantContext(null, async (tx) => {
      const tenant = await tx.tenant.findFirst({
        where: { id: tenantId, deleted_at: null },
      });

      if (!tenant) {
        throw new AppException('NOT_FOUND', 'Tenant not found');
      }
      if (tenant.status === TenantStatus.active) {
        throw new AppException('CONFLICT', 'Tenant is already active');
      }

      await tx.tenant.update({
        where: { id: tenantId },
        data: { status: TenantStatus.active },
      });

      // Restore only suspended stores to active; archived/deleted/draft remain unchanged
      await tx.store.updateMany({
        where: {
          tenant_id: tenantId,
          deleted_at: null,
          status: StoreStatus.suspended,
        },
        data: { status: StoreStatus.active },
      });

      await tx.auditLog.create({
        data: {
          tenant_id: null,
          actor_id: actorId,
          action: 'tenant.activate',
          resource: 'tenant',
          resource_id: tenantId,
          metadata: {},
        },
      });

      return { id: tenantId, status: TenantStatus.active };
    });
  }
}
