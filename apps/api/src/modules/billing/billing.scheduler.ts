import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { SubscriptionStatus } from '@prisma/client';

import { PrismaService } from '../../infrastructure/prisma.service.js';

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class BillingScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(BillingScheduler.name);
  private intervalHandle: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly prisma: PrismaService) {}

  onApplicationBootstrap(): void {
    // Run once immediately at startup, then every 24 hours
    void this.handleTrialExpiry();
    this.intervalHandle = setInterval(() => void this.handleTrialExpiry(), TWENTY_FOUR_HOURS_MS);
  }

  onApplicationShutdown(): void {
    if (this.intervalHandle !== null) {
      clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
  }

  async handleTrialExpiry(): Promise<void> {
    this.logger.log('Running daily trial expiry check');
    const now = new Date();

    try {
      // 1. Pause subscriptions whose trial has expired
      const expired = await this.prisma.withTenantContext(null, async (tx) => {
        return tx.subscription.updateMany({
          where: {
            status: SubscriptionStatus.trialing,
            trial_ends_at: { lt: now },
          },
          data: { status: SubscriptionStatus.paused },
        });
      });

      if (expired.count > 0) {
        this.logger.log(`Paused ${expired.count} expired trial(s)`);
      }

      // 2. Find trials expiring within the next 2 days (for warning emails)
      const warningDate = new Date(now);
      warningDate.setDate(warningDate.getDate() + 2);

      const expiringSoon = await this.prisma.withTenantContext(null, async (tx) => {
        return tx.subscription.findMany({
          where: {
            status: SubscriptionStatus.trialing,
            trial_ends_at: { gte: now, lte: warningDate },
          },
          include: { tenant: { select: { id: true, name: true } } },
        });
      });

      for (const sub of expiringSoon) {
        this.logger.log(`Trial warning: tenant ${sub.tenant_id} (${sub.tenant.name}) expires soon`);
        // TODO: send email when email service is wired up here
      }
    } catch (err) {
      this.logger.error({ error: err }, 'Trial expiry check failed');
    }
  }
}
