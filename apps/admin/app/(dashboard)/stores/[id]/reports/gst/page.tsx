'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Download, FileText } from 'lucide-react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { OrderListItem } from '@omsaas/shared-types';

// ---- Types ----

// Extended order item that may carry GST breakdown fields from the API
type GstOrderListItem = OrderListItem & {
  cgst_total?: string | null;
  sgst_total?: string | null;
  igst_total?: string | null;
  tax_type?: 'IGST' | 'CGST_SGST' | null;
};

interface GstSummary {
  total_orders: number;
  total_taxable: number;
  total_cgst: number;
  total_sgst: number;
  total_igst: number;
  total_tax: number;
}

interface GstRow {
  order_number: number;
  order_id: string;
  date: string;
  email: string;
  taxable: number;
  tax_type: string;
  cgst: number;
  sgst: number;
  igst: number;
  total_tax: number;
}

// ---- Date helpers ----

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function financialYearStart(): string {
  const now = new Date();
  const year = now.getMonth() < 3 ? now.getFullYear() - 1 : now.getFullYear();
  return `${year}-04-01`;
}

function fmt2(n: number): string {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ---- CSV export ----

function exportGstCsv(rows: GstRow[], from: string, to: string): void {
  const headers = [
    'Order #',
    'Date',
    'Customer Email',
    'Taxable Value (₹)',
    'Tax Type',
    'CGST (₹)',
    'SGST (₹)',
    'IGST (₹)',
    'Total Tax (₹)',
  ];
  const lines = rows.map((r) => [
    r.order_number,
    r.date,
    r.email,
    r.taxable.toFixed(2),
    r.tax_type,
    r.cgst.toFixed(2),
    r.sgst.toFixed(2),
    r.igst.toFixed(2),
    r.total_tax.toFixed(2),
  ]);
  const csv = [headers, ...lines].map((row) => row.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gst-report-${from}-${to}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ---- Stat card ----

interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
}

function StatCard({ label, value, sub }: StatCardProps) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

// ---- Main Page ----

export default function GstReportPage() {
  const { id: storeId } = useParams<{ id: string }>();

  const [fromDate, setFromDate] = useState(financialYearStart());
  const [toDate, setToDate] = useState(today());

  // Pending date values (applied on "Apply" click)
  const [pendingFrom, setPendingFrom] = useState(financialYearStart());
  const [pendingTo, setPendingTo] = useState(today());

  const [orders, setOrders] = useState<GstOrderListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ---- Fetch orders ----
  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;

    setLoading(true);
    setError(null);

    browserSdk(token)
      .listOrders(storeId, { limit: 200 })
      .then((res) => {
        const list = (res.data ?? []) as GstOrderListItem[];
        // Client-side date filter
        const filtered = list.filter((o) => {
          const d = o.created_at.slice(0, 10);
          return d >= fromDate && d <= toDate;
        });
        setOrders(filtered);
      })
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load orders');
      })
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, fromDate, toDate]);

  function handleApply() {
    setFromDate(pendingFrom);
    setToDate(pendingTo);
  }

  // ---- Build GST rows ----
  const gstRows: GstRow[] = orders.map((o) => {
    const taxAmount = parseFloat(o.tax_amount ?? '0');
    const cgst = parseFloat(o.cgst_total ?? '0');
    const sgst = parseFloat(o.sgst_total ?? '0');
    const igst = parseFloat(o.igst_total ?? '0');
    const taxType =
      o.tax_type === 'CGST_SGST'
        ? 'CGST + SGST'
        : o.tax_type === 'IGST'
          ? 'IGST'
          : taxAmount > 0
            ? 'GST'
            : 'None';

    // Taxable value = total - tax - shipping + discount
    const total = parseFloat(o.total);
    const tax = taxAmount;
    const taxable = total - tax;

    return {
      order_number: o.order_number,
      order_id: o.id,
      date: o.created_at.slice(0, 10),
      email: o.email,
      taxable: Math.max(0, taxable),
      tax_type: taxType,
      cgst,
      sgst,
      igst,
      total_tax: taxAmount,
    };
  });

  // ---- Summary ----
  const summary: GstSummary = gstRows.reduce<GstSummary>(
    (acc, row) => ({
      total_orders: acc.total_orders + 1,
      total_taxable: acc.total_taxable + row.taxable,
      total_cgst: acc.total_cgst + row.cgst,
      total_sgst: acc.total_sgst + row.sgst,
      total_igst: acc.total_igst + row.igst,
      total_tax: acc.total_tax + row.total_tax,
    }),
    { total_orders: 0, total_taxable: 0, total_cgst: 0, total_sgst: 0, total_igst: 0, total_tax: 0 },
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-muted-foreground" />
          <h1 className="text-2xl font-semibold">GST Report</h1>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={gstRows.length === 0}
          onClick={() => exportGstCsv(gstRows, fromDate, toDate)}
        >
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Date range filter */}
      <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground" htmlFor="gst-from">
            From
          </label>
          <input
            id="gst-from"
            type="date"
            value={pendingFrom}
            max={pendingTo}
            onChange={(e) => setPendingFrom(e.target.value)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground" htmlFor="gst-to">
            To
          </label>
          <input
            id="gst-to"
            type="date"
            value={pendingTo}
            min={pendingFrom}
            onChange={(e) => setPendingTo(e.target.value)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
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

      {error ? <Alert variant="destructive">{error}</Alert> : null}

      {/* Summary cards */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-lg border bg-muted/20 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Total Orders" value={summary.total_orders.toString()} />
          <StatCard label="Taxable Value" value={`₹${fmt2(summary.total_taxable)}`} />
          <StatCard label="Total CGST" value={`₹${fmt2(summary.total_cgst)}`} />
          <StatCard label="Total SGST" value={`₹${fmt2(summary.total_sgst)}`} />
          <StatCard label="Total IGST" value={`₹${fmt2(summary.total_igst)}`} />
          <StatCard label="Tax Collected" value={`₹${fmt2(summary.total_tax)}`} />
        </div>
      )}

      {/* GSTR-1 table */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold">GSTR-1 Summary (Outward Supplies)</h2>
        <p className="text-xs text-muted-foreground">
          Showing {orders.length} order{orders.length !== 1 ? 's' : ''} from {fromDate} to {toDate}.
          HSN-level detail available once the dedicated GST report endpoint is deployed.
        </p>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading orders…</p>
        ) : gstRows.length === 0 ? (
          <div className="rounded-lg border bg-card p-10 text-center">
            <p className="text-muted-foreground">No orders in this date range.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="px-4 py-3 font-medium">Order #</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium text-right">Taxable Value</th>
                  <th className="px-4 py-3 font-medium">Tax Type</th>
                  <th className="px-4 py-3 font-medium text-right">CGST</th>
                  <th className="px-4 py-3 font-medium text-right">SGST</th>
                  <th className="px-4 py-3 font-medium text-right">IGST</th>
                  <th className="px-4 py-3 font-medium text-right">Total Tax</th>
                </tr>
              </thead>
              <tbody>
                {gstRows.map((row) => (
                  <tr key={row.order_id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium">#{row.order_number}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.date}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.email}</td>
                    <td className="px-4 py-3 text-right">₹{fmt2(row.taxable)}</td>
                    <td className="px-4 py-3">
                      {row.tax_type !== 'None' ? (
                        <span className="inline-block rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                          {row.tax_type}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {row.cgst > 0 ? `₹${fmt2(row.cgst)}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {row.sgst > 0 ? `₹${fmt2(row.sgst)}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {row.igst > 0 ? `₹${fmt2(row.igst)}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {row.total_tax > 0 ? `₹${fmt2(row.total_tax)}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t bg-muted/30 font-semibold">
                  <td className="px-4 py-3" colSpan={3}>
                    Totals ({summary.total_orders} orders)
                  </td>
                  <td className="px-4 py-3 text-right">₹{fmt2(summary.total_taxable)}</td>
                  <td className="px-4 py-3" />
                  <td className="px-4 py-3 text-right">₹{fmt2(summary.total_cgst)}</td>
                  <td className="px-4 py-3 text-right">₹{fmt2(summary.total_sgst)}</td>
                  <td className="px-4 py-3 text-right">₹{fmt2(summary.total_igst)}</td>
                  <td className="px-4 py-3 text-right">₹{fmt2(summary.total_tax)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
