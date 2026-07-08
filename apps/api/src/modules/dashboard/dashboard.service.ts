import { Injectable } from '@nestjs/common';
import { OrderStatus } from '@prisma/client';

import { PrismaService } from '../../infrastructure/prisma.service.js';

export interface DashboardStats {
  revenue_this_month: number;
  orders_today: number;
  total_customers: number;
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(tenantId: string): Promise<DashboardStats> {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const [revenueAgg, ordersToday, customerCount] = await Promise.all([
        tx.order.aggregate({
          where: {
            tenant_id: tenantId,
            status: { notIn: [OrderStatus.cancelled] },
            created_at: { gte: startOfMonth },
          },
          _sum: { total: true },
        }),

        tx.order.count({
          where: {
            tenant_id: tenantId,
            created_at: { gte: startOfToday },
          },
        }),

        tx.customer.count({
          where: {
            tenant_id: tenantId,
            deleted_at: null,
          },
        }),
      ]);

      return {
        revenue_this_month: Number(revenueAgg._sum.total ?? 0),
        orders_today: ordersToday,
        total_customers: customerCount,
      };
    });
  }
}
