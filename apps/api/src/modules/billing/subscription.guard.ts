import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SubscriptionStatus } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';
import { TenantContext } from '../../tenancy/tenant-context.js';
import { IS_PUBLIC } from '../auth/jwt-auth.guard.js';

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenantContext,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Skip public routes
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const tenantId = this.ctx.current()?.tenantId;
    if (!tenantId) return true; // No tenant context (super-admin) — skip

    // Check subscription status using bypass-RLS context
    const sub = await this.prisma.withTenantContext(null, async (tx) => {
      return tx.subscription.findUnique({
        where: { tenant_id: tenantId },
        select: { status: true, trial_ends_at: true },
      });
    });

    if (!sub) return true; // No subscription yet — allow (billing page will prompt)

    if (sub.status === SubscriptionStatus.paused) {
      throw new AppException(
        'PAYMENT_REQUIRED',
        'Your subscription has been suspended. Please subscribe to continue.',
      );
    }

    // Auto-suspend if trial has expired
    if (sub.status === SubscriptionStatus.trialing && sub.trial_ends_at && sub.trial_ends_at < new Date()) {
      await this.prisma.withTenantContext(null, async (tx) => {
        await tx.subscription.update({
          where: { tenant_id: tenantId },
          data: { status: SubscriptionStatus.paused },
        });
      });
      throw new AppException(
        'PAYMENT_REQUIRED',
        'Your free trial has expired. Please subscribe to continue.',
      );
    }

    return true;
  }
}
