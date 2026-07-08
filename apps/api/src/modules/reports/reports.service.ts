import { Injectable, Logger } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { ReportGranularity, ReportQueryDto } from './dto/index.js';

// ---- Raw query result interfaces ----

interface RawSalesPeriodRow {
  period: Date;
  revenue: string;
  orders: bigint;
}

interface RawOrderStatusRow {
  status: string;
  count: bigint;
  revenue: string;
}

interface RawTopProductRow {
  product_id: string | null;
  product_name: string;
  quantity_sold: bigint;
  revenue: string;
}

interface RawCustomerStatsRow {
  total_customers: bigint;
  new_customers: bigint;
  returning_customers: bigint;
}

// ---- Public output interfaces ----

export interface SalesSummary {
  total_revenue: string;
  order_count: number;
  avg_order_value: string;
}

export interface SalesSeriesItem {
  date: string;
  revenue: string;
  orders: number;
}

export interface SalesReportResult {
  summary: SalesSummary;
  series: SalesSeriesItem[];
}

export interface OrderStatusBreakdownItem {
  status: string;
  count: number;
  revenue: string;
}

export interface OrdersReportResult {
  breakdown: OrderStatusBreakdownItem[];
}

export interface TopProductItem {
  product_id: string | null;
  product_name: string;
  quantity_sold: number;
  revenue: string;
}

export interface ProductsReportResult {
  top_products: TopProductItem[];
}

export interface CustomersReportResult {
  new_customers: number;
  returning_customers: number;
  total_customers: number;
}

// ---- Resolved date range (always present so SQL is uniform) ----

interface DateRange {
  start: Date;
  end: Date;
  granularity: ReportGranularity;
}

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Daily / weekly / monthly revenue breakdown for a store.
   * Excludes cancelled orders.
   */
  async getSales(
    tenantId: string,
    storeId: string,
    query: ReportQueryDto,
  ): Promise<SalesReportResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      const { start, end, granularity } = this.resolveDateRange(query);

      const rows = await tx.$queryRaw<RawSalesPeriodRow[]>(
        Prisma.sql`
          SELECT
            DATE_TRUNC(${granularity}, created_at)  AS period,
            COALESCE(SUM(total), 0)::text            AS revenue,
            COUNT(*)                                 AS orders
          FROM orders
          WHERE store_id   = ${storeId}::uuid
            AND tenant_id  = ${tenantId}::uuid
            AND status     != 'cancelled'::order_status
            AND created_at >= ${start}
            AND created_at <= ${end}
          GROUP BY period
          ORDER BY period ASC
        `,
      );

      const totalRevenue = rows.reduce((sum, r) => sum + parseFloat(r.revenue), 0);
      const totalOrders = rows.reduce((sum, r) => sum + Number(r.orders), 0);

      this.logger.debug(
        { storeId, start, end, granularity, rowCount: rows.length },
        'Sales report computed',
      );

      return {
        summary: {
          total_revenue: totalRevenue.toFixed(2),
          order_count: totalOrders,
          avg_order_value:
            totalOrders > 0 ? (totalRevenue / totalOrders).toFixed(2) : '0.00',
        },
        series: rows.map((r) => ({
          date: r.period.toISOString().slice(0, 10),
          revenue: parseFloat(r.revenue).toFixed(2),
          orders: Number(r.orders),
        })),
      };
    });
  }

  /**
   * Order count and revenue grouped by status.
   */
  async getOrdersBreakdown(
    tenantId: string,
    storeId: string,
    query: ReportQueryDto,
  ): Promise<OrdersReportResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      const { start, end } = this.resolveDateRange(query);

      const rows = await tx.$queryRaw<RawOrderStatusRow[]>(
        Prisma.sql`
          SELECT
            status::text                    AS status,
            COUNT(*)                        AS count,
            COALESCE(SUM(total), 0)::text   AS revenue
          FROM orders
          WHERE store_id   = ${storeId}::uuid
            AND tenant_id  = ${tenantId}::uuid
            AND created_at >= ${start}
            AND created_at <= ${end}
          GROUP BY status
          ORDER BY count DESC
        `,
      );

      return {
        breakdown: rows.map((r) => ({
          status: r.status,
          count: Number(r.count),
          revenue: parseFloat(r.revenue).toFixed(2),
        })),
      };
    });
  }

  /**
   * Top 10 products by revenue, joining order_line_items to orders.
   * Products are identified by (product_id, title) pair.
   * Excludes cancelled orders.
   */
  async getTopProducts(
    tenantId: string,
    storeId: string,
    query: ReportQueryDto,
  ): Promise<ProductsReportResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      const { start, end } = this.resolveDateRange(query);

      const rows = await tx.$queryRaw<RawTopProductRow[]>(
        Prisma.sql`
          SELECT
            li.product_id::text                               AS product_id,
            li.title                                          AS product_name,
            SUM(li.quantity)                                  AS quantity_sold,
            COALESCE(SUM(li.price * li.quantity), 0)::text    AS revenue
          FROM order_line_items li
          JOIN orders o ON o.id = li.order_id
          WHERE li.store_id   = ${storeId}::uuid
            AND li.tenant_id  = ${tenantId}::uuid
            AND o.status      != 'cancelled'::order_status
            AND o.created_at  >= ${start}
            AND o.created_at  <= ${end}
          GROUP BY li.product_id, li.title
          ORDER BY SUM(li.price * li.quantity) DESC
          LIMIT 10
        `,
      );

      return {
        top_products: rows.map((r) => ({
          product_id: r.product_id ?? null,
          product_name: r.product_name,
          quantity_sold: Number(r.quantity_sold),
          revenue: parseFloat(r.revenue).toFixed(2),
        })),
      };
    });
  }

  /**
   * Customer acquisition stats: new vs returning, based on whether the
   * customer's very first order (store-scoped) falls within the period.
   */
  async getCustomers(
    tenantId: string,
    storeId: string,
    query: ReportQueryDto,
  ): Promise<CustomersReportResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      const { start, end } = this.resolveDateRange(query);

      const rows = await tx.$queryRaw<RawCustomerStatsRow[]>(
        Prisma.sql`
          WITH period_customers AS (
            SELECT DISTINCT customer_id
            FROM orders
            WHERE store_id   = ${storeId}::uuid
              AND tenant_id  = ${tenantId}::uuid
              AND customer_id IS NOT NULL
              AND status      != 'cancelled'::order_status
              AND created_at  >= ${start}
              AND created_at  <= ${end}
          ),
          first_orders AS (
            SELECT
              customer_id,
              MIN(created_at) AS first_order_at
            FROM orders
            WHERE store_id   = ${storeId}::uuid
              AND tenant_id  = ${tenantId}::uuid
              AND customer_id IS NOT NULL
              AND status      != 'cancelled'::order_status
            GROUP BY customer_id
          )
          SELECT
            COUNT(*)::bigint                                                                       AS total_customers,
            SUM(CASE WHEN fo.first_order_at >= ${start} THEN 1 ELSE 0 END)::bigint               AS new_customers,
            SUM(CASE WHEN fo.first_order_at <  ${start} THEN 1 ELSE 0 END)::bigint               AS returning_customers
          FROM period_customers pc
          JOIN first_orders fo ON fo.customer_id = pc.customer_id
        `,
      );

      const row = rows[0];
      return {
        total_customers: Number(row?.total_customers ?? 0),
        new_customers: Number(row?.new_customers ?? 0),
        returning_customers: Number(row?.returning_customers ?? 0),
      };
    });
  }

  // ---- Private helpers ----

  /**
   * Resolve optional date range query params to concrete Date objects.
   * Falls back to an epoch start / now-end so queries are always bounded.
   */
  private resolveDateRange(query: ReportQueryDto): DateRange {
    const start = query.start_date
      ? new Date(`${query.start_date}T00:00:00.000Z`)
      : new Date('2000-01-01T00:00:00.000Z');

    const end = query.end_date
      ? new Date(`${query.end_date}T23:59:59.999Z`)
      : new Date();

    const granularity = query.granularity ?? ReportGranularity.DAY;

    return { start, end, granularity };
  }

  private async assertStore(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
  ): Promise<void> {
    const store = await tx.store.findFirst({
      where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      select: { id: true },
    });
    if (!store) {
      throw new AppException('NOT_FOUND', 'Store not found');
    }
  }
}
