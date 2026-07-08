import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(PrismaService.name);

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.log.log('Prisma connected');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /**
   * Run `fn` inside a transaction where `SET LOCAL app.tenant_id` is applied.
   * This activates the Row-Level Security policies declared in the initial migration.
   * Pass `tenantId = null` only for system-level operations (super admin).
   */
  async withTenantContext<T>(
    tenantId: string | null,
    fn: (tx: PrismaClient) => Promise<T>,
  ): Promise<T> {
    return this.$transaction(async (tx) => {
      if (tenantId) {
        await tx.$executeRawUnsafe(`SET LOCAL app.tenant_id = '${tenantId.replace(/'/g, "''")}'`);
      } else {
        await tx.$executeRawUnsafe(`SET LOCAL app.bypass_rls = 'on'`);
      }
      return fn(tx as PrismaClient);
    });
  }
}
