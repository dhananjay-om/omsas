'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { Invoice, Order, OrderLineItem } from '@omsaas/shared-types';

// ---- GST extended types ----

type GstOrder = Order & {
  tax_type?: 'IGST' | 'CGST_SGST' | null;
  cgst_total?: string | null;
  sgst_total?: string | null;
  igst_total?: string | null;
  buyer_gstin?: string | null;
};

type GstLineItem = OrderLineItem & {
  hsn_code?: string | null;
};

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-gray-100 text-gray-700',
  authorized: 'bg-blue-100 text-blue-700',
  paid: 'bg-green-100 text-green-700',
  fulfilled: 'bg-indigo-100 text-indigo-700',
  delivered: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
  refunded: 'bg-orange-100 text-orange-700',
  partially_refunded: 'bg-orange-100 text-orange-700',
  returned: 'bg-yellow-100 text-yellow-700',
};

const FULFILLMENT_STATUS_BADGE: Record<string, string> = {
  pending: 'bg-gray-100 text-gray-700',
  open: 'bg-blue-100 text-blue-700',
  shipped: 'bg-indigo-100 text-indigo-700',
  delivered: 'bg-emerald-100 text-emerald-700',
  success: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
  error: 'bg-red-100 text-red-700',
  failure: 'bg-red-100 text-red-700',
};

const INVOICE_STATUS_BADGE: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700',
  issued: 'bg-green-100 text-green-700',
  void: 'bg-red-100 text-red-700',
};

const CARRIERS = ['Delhivery', 'BlueDart', 'DTDC', 'DHL', 'FedEx', 'Custom'];

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[status] ?? 'bg-gray-100 text-gray-700'}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

function FulfillBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${FULFILLMENT_STATUS_BADGE[status] ?? 'bg-gray-100 text-gray-700'}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

type OrderWithPayment = Order & { payment_method?: string };

export default function OrderDetailPage() {
  const { id: storeId, orderId } = useParams<{ id: string; orderId: string }>();
  const router = useRouter();

  const [order, setOrder] = useState<GstOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Action states
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Cancel dialog
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  // Add note
  const [noteBody, setNoteBody] = useState('');
  const [noteLoading, setNoteLoading] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  // Fulfillment form
  const [showFulfillForm, setShowFulfillForm] = useState(false);
  const [fulfillCarrier, setFulfillCarrier] = useState('');
  const [fulfillTracking, setFulfillTracking] = useState('');
  const [fulfillTrackingUrl, setFulfillTrackingUrl] = useState('');
  const [fulfillLoading, setFulfillLoading] = useState(false);
  const [fulfillError, setFulfillError] = useState<string | null>(null);

  // Invoices
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);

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
      client.getOrder(storeId, orderId),
      client.listInvoices(storeId, orderId).catch(() => [] as Invoice[]),
    ])
      .then(([ord, invs]) => {
        setOrder(ord as GstOrder);
        setInvoices(invs);
      })
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load order');
      })
      .finally(() => setLoading(false));
  }, [storeId, orderId, router]);

  async function performAction(
    fn: (client: ReturnType<typeof browserSdk>) => Promise<Order>,
    successMsg?: string,
  ) {
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    setActionLoading(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const updated = await fn(browserSdk(token));
      setOrder(updated as GstOrder);
      if (successMsg) setActionSuccess(successMsg);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setActionError(e.errors?.[0]?.message ?? 'Action failed');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleAuthorize() {
    await performAction((client) => client.authorizeOrder(storeId, orderId));
  }

  async function handleCapture() {
    await performAction((client) => client.captureOrder(storeId, orderId));
  }

  async function handleMarkFulfilled() {
    await performAction((client) => client.markOrderFulfilled(storeId, orderId));
  }

  async function handleMarkDelivered() {
    await performAction((client) => client.markOrderDelivered(storeId, orderId));
  }

  async function handleCancel() {
    await performAction((client) =>
      client.cancelOrder(storeId, orderId, { reason: cancelReason || undefined }),
    );
    setShowCancelDialog(false);
    setCancelReason('');
  }

  async function handleMarkPaid() {
    await performAction(
      (client) => client.updateOrder(storeId, orderId, { status: 'paid' }),
      'Payment marked as collected.',
    );
  }

  async function handleMarkShipped() {
    await performAction(
      (client) => client.updateOrder(storeId, orderId, { status: 'fulfilled' }),
      'Order marked as shipped.',
    );
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteBody.trim()) return;
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    setNoteLoading(true);
    setNoteError(null);
    try {
      const event = await browserSdk(token).addOrderNote(storeId, orderId, { body: noteBody.trim() });
      setOrder((prev) =>
        prev ? { ...prev, events: [...(prev.events ?? []), event] } : prev,
      );
      setNoteBody('');
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setNoteError(e.errors?.[0]?.message ?? 'Failed to add note');
    } finally {
      setNoteLoading(false);
    }
  }

  async function handleCreateFulfillment(e: React.FormEvent) {
    e.preventDefault();
    if (!order) return;
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    const itemsToFulfill = (order.line_items ?? [])
      .filter((item) => item.quantity > item.fulfilled_quantity)
      .map((item) => ({
        line_item_id: item.id,
        quantity: item.quantity - item.fulfilled_quantity,
      }));
    if (itemsToFulfill.length === 0) return;
    setFulfillLoading(true);
    setFulfillError(null);
    try {
      await browserSdk(token).createFulfillment(storeId, orderId, {
        items: itemsToFulfill,
        tracking_company: fulfillCarrier || undefined,
        tracking_number: fulfillTracking || undefined,
        tracking_url: fulfillTrackingUrl || undefined,
      });
      const updated = await browserSdk(token).getOrder(storeId, orderId);
      setOrder(updated as GstOrder);
      setShowFulfillForm(false);
      setFulfillCarrier('');
      setFulfillTracking('');
      setFulfillTrackingUrl('');
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setFulfillError(e.errors?.[0]?.message ?? 'Failed to create fulfillment');
    } finally {
      setFulfillLoading(false);
    }
  }

  async function handleMarkFulfillmentShipped(fulfillmentId: string) {
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    setFulfillLoading(true);
    setFulfillError(null);
    try {
      await browserSdk(token).markFulfillmentShipped(storeId, orderId, fulfillmentId);
      const updated = await browserSdk(token).getOrder(storeId, orderId);
      setOrder(updated as GstOrder);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setFulfillError(e.errors?.[0]?.message ?? 'Failed to mark as shipped');
    } finally {
      setFulfillLoading(false);
    }
  }

  async function handleMarkFulfillmentDelivered(fulfillmentId: string) {
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    setFulfillLoading(true);
    setFulfillError(null);
    try {
      await browserSdk(token).markFulfillmentDelivered(storeId, orderId, fulfillmentId);
      const updated = await browserSdk(token).getOrder(storeId, orderId);
      setOrder(updated as GstOrder);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setFulfillError(e.errors?.[0]?.message ?? 'Failed to mark as delivered');
    } finally {
      setFulfillLoading(false);
    }
  }

  async function handleGenerateInvoice() {
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    setInvoiceLoading(true);
    setInvoiceError(null);
    try {
      const invoice = await browserSdk(token).generateInvoice(storeId, orderId);
      setInvoices((prev) => [...prev, invoice]);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setInvoiceError(e.errors?.[0]?.message ?? 'Failed to generate invoice');
    } finally {
      setInvoiceLoading(false);
    }
  }

  async function handleVoidInvoice(invoiceId: string) {
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    setInvoiceLoading(true);
    setInvoiceError(null);
    try {
      const updated = await browserSdk(token).voidInvoice(storeId, orderId, invoiceId);
      setInvoices((prev) => prev.map((inv) => (inv.id === invoiceId ? updated : inv)));
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setInvoiceError(e.errors?.[0]?.message ?? 'Failed to void invoice');
    } finally {
      setInvoiceLoading(false);
    }
  }

  async function handleDownloadInvoice(invoiceId: string) {
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    setInvoiceError(null);
    try {
      const result = await browserSdk(token).getInvoiceHtml(storeId, orderId, invoiceId);
      const blob = new Blob([result.html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setInvoiceError(e.errors?.[0]?.message ?? 'Failed to download invoice');
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  if (error || !order) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive">{error ?? 'Order not found'}</Alert>
        <Link href={`/stores/${storeId}/orders`} className="text-sm text-primary hover:underline">
          Back to Orders
        </Link>
      </div>
    );
  }

  const isCod = (order as OrderWithPayment).payment_method === 'cod';
  const canAuthorize = !isCod && order.status === 'pending';
  const canCapture = !isCod && (order.status === 'authorized' || order.status === 'pending');
  const canMarkPaid = isCod && ['pending', 'confirmed'].includes(order.status);
  const canFulfill = order.status === 'paid';
  const canDeliver = order.status === 'fulfilled';
  const canCancel = !['delivered', 'cancelled', 'refunded', 'partially_refunded', 'returned'].includes(order.status);

  const hasUnfulfilledItems = (order.line_items ?? []).some(
    (item) => item.quantity > item.fulfilled_quantity,
  );
  const canCreateFulfillment =
    hasUnfulfilledItems &&
    ['confirmed', 'paid', 'fulfilled', 'shipped', 'out_for_delivery'].includes(order.status);

  const shippingParts = [
    order.shipping_name,
    order.shipping_address1,
    order.shipping_address2,
    order.shipping_city,
    order.shipping_province,
    order.shipping_zip,
    order.shipping_country_code,
  ].filter(Boolean);

  const fulfillments = order.fulfillments ?? [];
  const fulfillmentSummaryBadge = (() => {
    if (order.status === 'delivered') return { label: 'Delivered', className: 'bg-emerald-100 text-emerald-700' };
    if (fulfillments.length > 0 && fulfillments.every((f) => ['shipped', 'delivered', 'success'].includes(f.status))) {
      return { label: 'Shipped', className: 'bg-indigo-100 text-indigo-700' };
    }
    if (fulfillments.length > 0) return { label: 'Partially Fulfilled', className: 'bg-amber-100 text-amber-700' };
    return { label: 'Unfulfilled', className: 'bg-gray-100 text-gray-700' };
  })();

  const statusSteps = [
    { label: 'Order Placed', done: true },
    {
      label: 'Payment Confirmed',
      done: !['pending'].includes(order.status) && order.status !== 'cancelled',
    },
    { label: 'Fulfillment Created', done: fulfillments.length > 0 },
    {
      label: 'Shipped',
      done: ['fulfilled', 'delivered', 'shipped', 'out_for_delivery'].includes(order.status),
    },
    { label: 'Delivered', done: order.status === 'delivered' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Link
              href={`/stores/${storeId}/orders`}
              className="text-sm text-muted-foreground hover:underline"
            >
              Orders
            </Link>
            <span className="text-muted-foreground">/</span>
            <h1 className="text-2xl font-semibold">Order #{order.order_number}</h1>
            <StatusBadge status={order.status} />
            {isCod ? (
              <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium bg-orange-100 text-orange-700">
                COD
              </span>
            ) : (
              <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium bg-blue-100 text-blue-700">
                Card
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Placed on {new Date(order.created_at).toLocaleString()}
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {actionError ? (
            <p className="text-xs text-destructive">{actionError}</p>
          ) : null}
          {actionSuccess ? (
            <p className="text-xs text-green-600">{actionSuccess}</p>
          ) : null}
          {canAuthorize ? (
            <Button
              size="sm"
              variant="outline"
              disabled={actionLoading}
              onClick={handleAuthorize}
            >
              Mark Authorized
            </Button>
          ) : null}
          {canCapture ? (
            <Button size="sm" disabled={actionLoading} onClick={handleCapture}>
              {order.status === 'authorized' ? 'Capture Payment' : 'Mark Paid'}
            </Button>
          ) : null}
          {canMarkPaid ? (
            <Button size="sm" disabled={actionLoading} onClick={handleMarkPaid}>
              Mark Payment Collected
            </Button>
          ) : null}
          {canFulfill ? (
            <Button
              size="sm"
              disabled={actionLoading}
              onClick={isCod ? handleMarkShipped : handleMarkFulfilled}
            >
              {isCod ? 'Mark as Shipped' : 'Mark Fulfilled'}
            </Button>
          ) : null}
          {canDeliver ? (
            <Button size="sm" disabled={actionLoading} onClick={handleMarkDelivered}>
              Mark Delivered
            </Button>
          ) : null}
          {canCancel && !showCancelDialog ? (
            <Button
              size="sm"
              variant="outline"
              disabled={actionLoading}
              onClick={() => setShowCancelDialog(true)}
            >
              Cancel Order
            </Button>
          ) : null}
        </div>
      </div>

      {/* Cancel confirmation dialog */}
      {showCancelDialog ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 space-y-3">
          <p className="text-sm font-medium text-destructive">Cancel this order?</p>
          <textarea
            rows={2}
            placeholder="Reason for cancellation (optional)…"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="destructive"
              disabled={actionLoading}
              onClick={handleCancel}
            >
              {actionLoading ? 'Cancelling…' : 'Confirm Cancel'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setShowCancelDialog(false);
                setCancelReason('');
              }}
            >
              Dismiss
            </Button>
          </div>
          {actionError ? <p className="text-xs text-destructive">{actionError}</p> : null}
        </div>
      ) : null}

      {/* Order Summary */}
      <div className="rounded-lg border bg-card text-sm">
        <div className="px-4 py-3 border-b bg-muted/30">
          <p className="font-medium text-xs uppercase tracking-wide text-muted-foreground">Order Summary</p>
        </div>
        <div className="px-4 py-3 space-y-2">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{order.currency} {parseFloat(order.subtotal).toFixed(2)}</span>
          </div>
          {parseFloat(order.discount_amount ?? '0') > 0 && (
            <div className="flex justify-between text-green-600">
              <span>
                Discount
                {order.discount_code ? (
                  <code className="ml-1 text-xs bg-green-50 border border-green-200 rounded px-1 py-0.5 font-mono">
                    {order.discount_code}
                  </code>
                ) : null}
              </span>
              <span>− {order.currency} {parseFloat(order.discount_amount ?? '0').toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-muted-foreground">Shipping</span>
            <span>{order.currency} {parseFloat(order.shipping_amount).toFixed(2)}</span>
          </div>
          {/* GST breakdown — show CGST/SGST or IGST when available */}
          {order.tax_type === 'CGST_SGST' ? (
            <>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">CGST</span>
                <span>
                  {order.currency}{' '}
                  {parseFloat(order.cgst_total ?? '0').toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">SGST</span>
                <span>
                  {order.currency}{' '}
                  {parseFloat(order.sgst_total ?? '0').toFixed(2)}
                </span>
              </div>
            </>
          ) : order.tax_type === 'IGST' ? (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">IGST</span>
              <span>
                {order.currency}{' '}
                {parseFloat(order.igst_total ?? '0').toFixed(2)}
              </span>
            </div>
          ) : parseFloat(order.tax_amount ?? '0') > 0 ? (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax</span>
              <span>
                {order.currency} {parseFloat(order.tax_amount).toFixed(2)}
              </span>
            </div>
          ) : null}
          <div className="flex justify-between font-semibold text-base border-t pt-2 mt-2">
            <span>Total</span>
            <span>{order.currency} {parseFloat(order.total).toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Line Items */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Line Items</h2>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Variant</th>
                <th className="px-4 py-3 font-medium">SKU</th>
                {(order.line_items ?? []).some((li) => (li as GstLineItem).hsn_code) ? (
                  <th className="px-4 py-3 font-medium">HSN</th>
                ) : null}
                <th className="px-4 py-3 font-medium">Qty</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Fulfilled</th>
              </tr>
            </thead>
            <tbody>
              {(order.line_items ?? []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">
                    No line items.
                  </td>
                </tr>
              ) : (
                (order.line_items ?? []).map((item) => {
                  const gstItem = item as GstLineItem;
                  const hasHsn = (order.line_items ?? []).some(
                    (li) => (li as GstLineItem).hsn_code,
                  );
                  return (
                    <tr key={item.id} className="border-b last:border-0">
                      <td className="px-4 py-3 font-medium">{item.title}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {item.variant_title ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{item.sku ?? '—'}</td>
                      {hasHsn ? (
                        <td className="px-4 py-3 text-muted-foreground">
                          {gstItem.hsn_code ? (
                            <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono">
                              {gstItem.hsn_code}
                            </code>
                          ) : (
                            '—'
                          )}
                        </td>
                      ) : null}
                      <td className="px-4 py-3">{item.quantity}</td>
                      <td className="px-4 py-3">
                        {order.currency} {parseFloat(item.price).toFixed(2)}
                      </td>
                      <td className="px-4 py-3">{item.fulfilled_quantity}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Fulfillment Panel */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold">Fulfillment</h2>
            <span
              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${fulfillmentSummaryBadge.className}`}
            >
              {fulfillmentSummaryBadge.label}
            </span>
          </div>
          {canCreateFulfillment && !showFulfillForm ? (
            <Button size="sm" variant="outline" onClick={() => setShowFulfillForm(true)}>
              Fulfill Items
            </Button>
          ) : null}
        </div>

        {fulfillError ? <Alert variant="destructive">{fulfillError}</Alert> : null}

        {/* Fulfill Items form */}
        {showFulfillForm ? (
          <form
            onSubmit={handleCreateFulfillment}
            className="rounded-lg border bg-card p-4 space-y-3"
          >
            <p className="text-sm font-medium">Fulfill Items</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Carrier</label>
                <select
                  value={fulfillCarrier}
                  onChange={(e) => setFulfillCarrier(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="">Select carrier…</option>
                  {CARRIERS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Tracking Number</label>
                <input
                  type="text"
                  placeholder="e.g. 1234567890"
                  value={fulfillTracking}
                  onChange={(e) => setFulfillTracking(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Tracking URL</label>
                <input
                  type="url"
                  placeholder="https://…"
                  value={fulfillTrackingUrl}
                  onChange={(e) => setFulfillTrackingUrl(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={fulfillLoading}>
                {fulfillLoading ? 'Fulfilling…' : 'Create Fulfillment'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowFulfillForm(false);
                  setFulfillCarrier('');
                  setFulfillTracking('');
                  setFulfillTrackingUrl('');
                  setFulfillError(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : null}

        {/* Fulfillments list */}
        {fulfillments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No fulfillments yet.</p>
        ) : (
          fulfillments.map((f) => (
            <div key={f.id} className="rounded-lg border bg-card p-4 text-sm space-y-2">
              <div className="flex items-center justify-between gap-3">
                <FulfillBadge status={f.status} />
                <div className="flex gap-2">
                  {['pending', 'open'].includes(f.status) ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={fulfillLoading}
                      onClick={() => handleMarkFulfillmentShipped(f.id)}
                    >
                      Mark as Shipped
                    </Button>
                  ) : null}
                  {f.status === 'shipped' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={fulfillLoading}
                      onClick={() => handleMarkFulfillmentDelivered(f.id)}
                    >
                      Mark as Delivered
                    </Button>
                  ) : null}
                </div>
              </div>
              {f.tracking_company ? (
                <p>
                  <span className="text-muted-foreground">Carrier: </span>
                  {f.tracking_company}
                </p>
              ) : null}
              {f.tracking_number ? (
                <p>
                  <span className="text-muted-foreground">Tracking: </span>
                  {f.tracking_url ? (
                    <a
                      href={f.tracking_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      {f.tracking_number}
                    </a>
                  ) : (
                    f.tracking_number
                  )}
                </p>
              ) : null}
              {f.shipped_at ? (
                <p>
                  <span className="text-muted-foreground">Shipped: </span>
                  {new Date(f.shipped_at).toLocaleString()}
                </p>
              ) : null}
              {f.delivered_at ? (
                <p>
                  <span className="text-muted-foreground">Delivered: </span>
                  {new Date(f.delivered_at).toLocaleString()}
                </p>
              ) : null}
              <p className="text-muted-foreground text-xs">
                Created {new Date(f.created_at).toLocaleString()}
              </p>
            </div>
          ))
        )}
      </section>

      {/* Invoice Panel */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Invoices</h2>
          <Button
            size="sm"
            variant="outline"
            disabled={invoiceLoading}
            onClick={handleGenerateInvoice}
          >
            {invoiceLoading ? 'Generating…' : 'Generate Invoice'}
          </Button>
        </div>

        {invoiceError ? <Alert variant="destructive">{invoiceError}</Alert> : null}

        {invoices.length === 0 ? (
          <p className="text-sm text-muted-foreground">No invoices yet.</p>
        ) : (
          invoices.map((inv) => (
            <div key={inv.id} className="rounded-lg border bg-card p-4 text-sm space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{inv.invoice_number}</span>
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${INVOICE_STATUS_BADGE[inv.status] ?? 'bg-gray-100 text-gray-700'}`}
                  >
                    {inv.status}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={invoiceLoading}
                    onClick={() => handleDownloadInvoice(inv.id)}
                  >
                    Download HTML
                  </Button>
                  {inv.status !== 'void' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={invoiceLoading}
                      onClick={() => handleVoidInvoice(inv.id)}
                    >
                      Void
                    </Button>
                  ) : null}
                </div>
              </div>
              {inv.issued_at ? (
                <p className="text-muted-foreground text-xs">
                  Issued {new Date(inv.issued_at).toLocaleDateString()}
                </p>
              ) : (
                <p className="text-muted-foreground text-xs">
                  Created {new Date(inv.created_at).toLocaleDateString()}
                </p>
              )}
            </div>
          ))
        )}
      </section>

      {/* Customer */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Customer</h2>
        <div className="rounded-lg border bg-card p-4 space-y-2 text-sm">
          <p>
            <span className="text-muted-foreground">Email: </span>
            {order.email}
          </p>
          {shippingParts.length > 0 ? (
            <div>
              <p className="text-muted-foreground mb-1">Shipping address:</p>
              <address className="not-italic space-y-0.5">
                {shippingParts.map((part, i) => (
                  <p key={i}>{part}</p>
                ))}
              </address>
            </div>
          ) : (
            <p className="text-muted-foreground">No shipping address.</p>
          )}
          {order.buyer_gstin ? (
            <p className="text-sm">
              <span className="text-muted-foreground">Buyer GSTIN: </span>
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono">
                {order.buyer_gstin}
              </code>
            </p>
          ) : null}
          {order.notes ? (
            <p>
              <span className="text-muted-foreground">Notes: </span>
              {order.notes}
            </p>
          ) : null}
        </div>
      </section>

      {/* Payment */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Payment</h2>
        <div className="rounded-lg border bg-card p-4 text-sm space-y-2">
          <p>
            <span className="text-muted-foreground">Method: </span>
            {isCod ? (
              <span className="font-medium">Cash on Delivery</span>
            ) : (
              <span className="font-medium capitalize">
                {(order as OrderWithPayment).payment_method ?? 'Card'}
              </span>
            )}
          </p>
          {isCod && order.status === 'paid' ? (
            <p>
              <span className="text-muted-foreground">Status: </span>
              <span className="font-medium text-green-600">Collected</span>
            </p>
          ) : isCod && order.status !== 'cancelled' ? (
            <p className="text-xs text-muted-foreground">Payment not yet collected.</p>
          ) : null}
        </div>
      </section>

      {/* Order Events */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Order Timeline</h2>
        {(order.events ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No events yet.</p>
        ) : (
          <div className="relative space-y-0">
            <div className="absolute left-3 top-0 bottom-0 w-px bg-border" />
            {(order.events ?? []).map((event) => (
              <div key={event.id} className="relative flex gap-4 pl-8 py-2">
                <div className="absolute left-2 top-3 h-2.5 w-2.5 rounded-full border-2 border-primary bg-background" />
                <div className="flex-1">
                  <p className="text-sm">{event.body}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {event.type} &middot; {new Date(event.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add Note */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Add Note</h2>
        {noteError ? <Alert variant="destructive">{noteError}</Alert> : null}
        <form onSubmit={handleAddNote} className="space-y-3">
          <textarea
            rows={3}
            placeholder="Add an internal note to this order…"
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            className="w-full max-w-xl rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
          <Button type="submit" size="sm" disabled={noteLoading || !noteBody.trim()}>
            {noteLoading ? 'Saving…' : 'Add Note'}
          </Button>
        </form>
      </section>

      {/* Order Progress */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Order Progress</h2>
        <div className="rounded-lg border bg-card p-4">
          {statusSteps.map((step, i) => (
            <div key={i} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  step.done
                    ? 'bg-green-100 text-green-600 border-2 border-green-400'
                    : 'bg-background text-muted-foreground border-2 border-border'
                }`}
              >
                {step.done ? '✓' : ''}
              </div>
              <span
                className={`text-sm ${step.done ? 'font-medium text-foreground' : 'text-muted-foreground'}`}
              >
                {step.label}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
