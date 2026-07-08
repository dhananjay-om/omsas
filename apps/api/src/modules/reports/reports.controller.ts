import { Controller, Get, Param, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { ReportQueryDto } from './dto/index.js';
import { ReportsService, SalesSeriesItem } from './reports.service.js';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/reports', version: '1' })
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly ctx: TenantContext,
  ) {}

  @Get('sales')
  @ApiOperation({ summary: 'Sales revenue breakdown by period (day/week/month)' })
  sales(@Param('storeId') storeId: string, @Query() query: ReportQueryDto) {
    const tenantId = this.ctx.requireTenant();
    return this.reportsService.getSales(tenantId, storeId, query);
  }

  @Get('orders')
  @ApiOperation({ summary: 'Order count and revenue grouped by status' })
  orders(@Param('storeId') storeId: string, @Query() query: ReportQueryDto) {
    const tenantId = this.ctx.requireTenant();
    return this.reportsService.getOrdersBreakdown(tenantId, storeId, query);
  }

  @Get('products')
  @ApiOperation({ summary: 'Top 10 products by revenue' })
  products(@Param('storeId') storeId: string, @Query() query: ReportQueryDto) {
    const tenantId = this.ctx.requireTenant();
    return this.reportsService.getTopProducts(tenantId, storeId, query);
  }

  @Get('customers')
  @ApiOperation({ summary: 'Customer acquisition stats: new vs returning' })
  customers(@Param('storeId') storeId: string, @Query() query: ReportQueryDto) {
    const tenantId = this.ctx.requireTenant();
    return this.reportsService.getCustomers(tenantId, storeId, query);
  }

  /**
   * Download the sales series as a CSV file.
   * Uses @Res({ passthrough: false }) so the global ResponseEnvelopeInterceptor
   * is bypassed and we control the response headers and body directly.
   */
  @Get('export/csv')
  @ApiOperation({ summary: 'Export sales report as CSV download' })
  async exportCsv(
    @Param('storeId') storeId: string,
    @Query() query: ReportQueryDto,
    @Res({ passthrough: false }) res: Response,
  ): Promise<void> {
    const tenantId = this.ctx.requireTenant();
    const data = await this.reportsService.getSales(tenantId, storeId, query);
    const csv = this.buildSalesCsv(data.series);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="sales-report.csv"');
    res.send(csv);
  }

  // ---- Private helpers ----

  private buildSalesCsv(series: SalesSeriesItem[]): string {
    const header = 'date,revenue,orders';
    const rows = series.map((r) => `${r.date},${r.revenue},${r.orders}`);
    return [header, ...rows].join('\n');
  }
}
