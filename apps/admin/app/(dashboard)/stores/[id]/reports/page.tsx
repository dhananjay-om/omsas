'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type {
  CustomersReport,
  OrdersReport,
  ProductsReport,
  ReportGranularity,
  SalesReport,
} from '@omsaas/shared-types';

// ── helpers ────────────────────────────────────────────────────────────────

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function thirtyDaysAgo(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

function fmt(value: string | number): string {
  const n = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(n)) return '—';
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtInt(value: number): string {
  return value.toLocaleString();
}

// ── status badge colours ────────────────────────────────────────────────────

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  authorized: 'bg-blue-100 text-blue-700',
  paid: 'bg-green-100 text-green-700',
  fulfilled: 'bg-indigo-100 text-indigo-700',
  delivered: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
  refunded: 'bg-orange-100 text-orange-700',
  partially_refunded: 'bg-orange-100 text-orange-700',
  returned: 'bg-yellow-100 text-yellow-700',
};

// ── types ───────────────────────────────────────────────────────────────────

type ActiveTab = 'sales' | 'orders' | 'products' | 'customers';

// ── SVG bar chart ───────────────────────────────────────────────────────────

interface BarChartProps {
  series: SalesReport['series'];
}

function SalesBarChart({ series }: BarChartProps) {
  if (series.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg border bg-muted/20">
        <p className="text-sm text-muted-foreground">No series data</p>
      </div>
    );
  }

  const maxRevenue = Math.max(...series.map((s) => parseFloat(s.revenue) || 0));

  // Show at most 30 bars; if more, sample every-other one
  const displayed = series.length > 30 ? series.filter((_, i) => i % 2 === 0) : series;

  const svgW = 800;
  const svgH = 200;
  const paddingTop = 24;
  const paddingBottom = 36;
  const paddingLeft = 8;
  const paddingRight = 8;
  const chartH = svgH - paddingTop - paddingBottom;
  const barAreaW = svgW - paddingLeft - paddingRight;
  const barW = Math.max(4, Math.floor(barAreaW / displayed.length) - 2);
  const gap = Math.floor(barAreaW / displayed.length);

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        width="100%"
        aria-label="Sales bar chart"
        role="img"
        style={{ minWidth: '300px' }}
      >
        {displayed.map((item, i) => {
          const revenue = parseFloat(item.revenue) || 0;
          const barH = maxRevenue > 0 ? Math.max(2, (revenue / maxRevenue) * chartH) : 2;
          const x = paddingLeft + i * gap;
          const y = paddingTop + chartH - barH;

          // Date label: show only YYYY-MM-DD, abbreviated
          const dateLabel = item.date.slice(5); // MM-DD

          // Revenue label above bar
          const revenueLabel =
            revenue >= 1000 ? `${(revenue / 1000).toFixed(1)}k` : revenue.toFixed(0);

          return (
            <g key={item.date}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                fill="#3b82f6"
                rx={2}
                aria-label={`${item.date}: $${revenue}`}
              />
              {/* Revenue label above bar */}
              <text
                x={x + barW / 2}
                y={y - 4}
                textAnchor="middle"
                fontSize="9"
                fill="#6b7280"
              >
                {revenueLabel}
              </text>
              {/* Date label below bar — only every 3rd to avoid clutter */}
              {i % 3 === 0 ? (
                <text
                  x={x + barW / 2}
                  y={svgH - 4}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#9ca3af"
                >
                  {dateLabel}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ── stat card ───────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: string | number;
}

function StatCard({ label, value }: StatCardProps) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

// ── main page ───────────────────────────────────────────────────────────────

export default function ReportsPage() {
  const { id: storeId } = useParams<{ id: string }>();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<ActiveTab>('sales');
  const [startDate, setStartDate] = useState<string>(thirtyDaysAgo);
  const [endDate, setEndDate] = useState<string>(today);
  const [granularity, setGranularity] = useState<ReportGranularity>('day');

  // Pending values — applied only when "Apply" is clicked
  const [pendingStart, setPendingStart] = useState<string>(thirtyDaysAgo);
  const [pendingEnd, setPendingEnd] = useState<string>(today);
  const [pendingGranularity, setPendingGranularity] = useState<ReportGranularity>('day');

  const [salesData, setSalesData] = useState<SalesReport | null>(null);
  const [ordersData, setOrdersData] = useState<OrdersReport | null>(null);
  const [productsData, setProductsData] = useState<ProductsReport | null>(null);
  const [customersData, setCustomersData] = useState<CustomersReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch all 4 reports whenever the applied date range / granularity changes
  useEffect(() => {
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }

    setLoading(true);
    setError(null);

    const client = browserSdk(token);

    Promise.all([
      client.getSalesReport(storeId, { start_date: startDate, end_date: endDate, granularity }),
      client.getOrdersReport(storeId, { start_date: startDate, end_date: endDate }),
      client.getProductsReport(storeId, { start_date: startDate, end_date: endDate }),
      client.getCustomersReport(storeId, { start_date: startDate, end_date: endDate }),
    ])
      .then(([sales, orders, products, customers]) => {
        setSalesData(sales);
        setOrdersData(orders);
        setProductsData(products);
        setCustomersData(customers);
      })
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load reports');
      })
      .finally(() => setLoading(false));
  }, [storeId, startDate, endDate, granularity, router]);

  function handleApply() {
    setStartDate(pendingStart);
    setEndDate(pendingEnd);
    setGranularity(pendingGranularity);
  }

  const TABS: Array<{ key: ActiveTab; label: string }> = [
    { key: 'sales', label: 'Sales' },
    { key: 'orders', label: 'Orders' },
    { key: 'products', label: 'Products' },
    { key: 'customers', label: 'Customers' },
  ];

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Reports & Analytics</h1>
      </div>

      {/* Date range controls */}
      <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground" htmlFor="start-date">
            Start Date
          </label>
          <input
            id="start-date"
            type="date"
            value={pendingStart}
            max={pendingEnd}
            onChange={(e) => setPendingStart(e.target.value)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground" htmlFor="end-date">
            End Date
          </label>
          <input
            id="end-date"
            type="date"
            value={pendingEnd}
            min={pendingStart}
            onChange={(e) => setPendingEnd(e.target.value)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground" htmlFor="granularity">
            Granularity
          </label>
          <select
            id="granularity"
            value={pendingGranularity}
            onChange={(e) => setPendingGranularity(e.target.value as ReportGranularity)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="day">Day</option>
            <option value="week">Week</option>
            <option value="month">Month</option>
          </select>
        </div>
        <button
          type="button"
          onClick={handleApply}
          disabled={loading}
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          Apply
        </button>
      </div>

      {/* Error */}
      {error ? <Alert variant="destructive">{error}</Alert> : null}

      {/* Tabs */}
      <div className="border-b">
        <nav className="-mb-px flex gap-6" aria-label="Report tabs">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`pb-3 text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? 'border-b-2 border-primary text-foreground'
                  : 'border-b-2 border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Loading skeleton */}
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading reports…</p>
      ) : (
        <>
          {/* ── Sales Tab ───────────────────────────────────────── */}
          {activeTab === 'sales' ? (
            <div className="space-y-6">
              {salesData ? (
                <>
                  {/* Summary cards */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <StatCard
                      label="Total Revenue"
                      value={`$${fmt(salesData.summary.total_revenue)}`}
                    />
                    <StatCard
                      label="Total Orders"
                      value={fmtInt(salesData.summary.order_count)}
                    />
                    <StatCard
                      label="Avg Order Value"
                      value={`$${fmt(salesData.summary.avg_order_value)}`}
                    />
                  </div>

                  {/* Bar chart */}
                  <div className="rounded-lg border bg-card p-4">
                    <h2 className="mb-4 text-sm font-medium text-muted-foreground">
                      Revenue over time
                    </h2>
                    <SalesBarChart series={salesData.series} />
                  </div>

                  {/* Series table */}
                  {salesData.series.length > 0 ? (
                    <div className="overflow-x-auto rounded-lg border">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b bg-muted/40 text-left">
                            <th className="px-4 py-3 font-medium">Date</th>
                            <th className="px-4 py-3 font-medium text-right">Revenue</th>
                            <th className="px-4 py-3 font-medium text-right">Orders</th>
                          </tr>
                        </thead>
                        <tbody>
                          {salesData.series.map((item) => (
                            <tr key={item.date} className="border-b last:border-0 hover:bg-muted/20">
                              <td className="px-4 py-2 text-muted-foreground">{item.date}</td>
                              <td className="px-4 py-2 text-right font-medium">
                                ${fmt(item.revenue)}
                              </td>
                              <td className="px-4 py-2 text-right">{fmtInt(item.orders)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="rounded-lg border bg-card p-10 text-center">
                  <p className="text-muted-foreground">No sales data for this period.</p>
                </div>
              )}
            </div>
          ) : null}

          {/* ── Orders Tab ──────────────────────────────────────── */}
          {activeTab === 'orders' ? (
            <div className="space-y-4">
              {ordersData && ordersData.breakdown.length > 0 ? (
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/40 text-left">
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium text-right">Count</th>
                        <th className="px-4 py-3 font-medium text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ordersData.breakdown.map((item) => (
                        <tr key={item.status} className="border-b last:border-0 hover:bg-muted/20">
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[item.status] ?? 'bg-gray-100 text-gray-700'}`}
                            >
                              {item.status.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-medium">
                            {fmtInt(item.count)}
                          </td>
                          <td className="px-4 py-3 text-right">${fmt(item.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-lg border bg-card p-10 text-center">
                  <p className="text-muted-foreground">No order data for this period.</p>
                </div>
              )}
            </div>
          ) : null}

          {/* ── Products Tab ─────────────────────────────────────── */}
          {activeTab === 'products' ? (
            <div className="space-y-4">
              {productsData && productsData.top_products.length > 0 ? (
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/40 text-left">
                        <th className="px-4 py-3 font-medium">#</th>
                        <th className="px-4 py-3 font-medium">Product Name</th>
                        <th className="px-4 py-3 font-medium text-right">Qty Sold</th>
                        <th className="px-4 py-3 font-medium text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productsData.top_products.map((item, idx) => (
                        <tr
                          key={item.product_id}
                          className={`border-b last:border-0 hover:bg-muted/20 ${idx === 0 ? 'bg-primary/5' : ''}`}
                        >
                          <td className="px-4 py-3 text-muted-foreground">{idx + 1}</td>
                          <td
                            className={`px-4 py-3 ${idx === 0 ? 'font-semibold' : 'font-medium'}`}
                          >
                            {item.product_name}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {fmtInt(item.quantity_sold)}
                          </td>
                          <td className="px-4 py-3 text-right">${fmt(item.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-lg border bg-card p-10 text-center">
                  <p className="text-muted-foreground">No product data for this period.</p>
                </div>
              )}
            </div>
          ) : null}

          {/* ── Customers Tab ────────────────────────────────────── */}
          {activeTab === 'customers' ? (
            <div className="space-y-4">
              {customersData ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <StatCard
                    label="New Customers"
                    value={fmtInt(customersData.new_customers)}
                  />
                  <StatCard
                    label="Returning Customers"
                    value={fmtInt(customersData.returning_customers)}
                  />
                  <StatCard
                    label="Total Customers"
                    value={fmtInt(customersData.total_customers)}
                  />
                </div>
              ) : (
                <div className="rounded-lg border bg-card p-10 text-center">
                  <p className="text-muted-foreground">No customer data for this period.</p>
                </div>
              )}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
