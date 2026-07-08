'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { storefrontApi, type CustomerOrderDetail } from '@/lib/api';

// ─── Status badge ────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-gray-100 text-gray-700',
  confirmed: 'bg-blue-100 text-blue-700',
  authorized: 'bg-blue-100 text-blue-700',
  paid: 'bg-blue-100 text-blue-700',
  fulfilled: 'bg-indigo-100 text-indigo-700',
  shipped: 'bg-indigo-100 text-indigo-700',
  out_for_delivery: 'bg-amber-100 text-amber-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

function statusLabel(s: string) {
  return s.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_STYLES[status] ?? 'bg-gray-100 text-gray-700';
  return (
    <span className={`inline-block rounded-full px-3 py-0.5 text-xs font-semibold ${cls}`}>
      {statusLabel(status)}
    </span>
  );
}

// ─── Timeline ────────────────────────────────────────────────────────────────

const TIMELINE = [
  {
    key: 'placed',
    label: 'Order Placed',
    doneStatuses: ['confirmed', 'authorized', 'paid', 'fulfilled', 'shipped', 'out_for_delivery', 'delivered'],
  },
  {
    key: 'confirmed',
    label: 'Payment Confirmed',
    doneStatuses: ['authorized', 'paid', 'fulfilled', 'shipped', 'out_for_delivery', 'delivered'],
  },
  {
    key: 'shipped',
    label: 'Shipped',
    doneStatuses: ['shipped', 'out_for_delivery', 'delivered'],
  },
  {
    key: 'out_for_delivery',
    label: 'Out for Delivery',
    doneStatuses: ['out_for_delivery', 'delivered'],
  },
  {
    key: 'delivered',
    label: 'Delivered',
    doneStatuses: ['delivered'],
  },
];

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
}

// ─── Page ────────────────────────────────────────────────────────────────────

const NON_CANCELLABLE = ['delivered', 'cancelled', 'refunded', 'partially_refunded', 'returned'];

export default function OrderDetailPage() {
  const params = useParams<{ storeHandle: string; orderId: string }>();
  const storeHandle = params.storeHandle;
  const orderId = params.orderId;
  const router = useRouter();

  const [order, setOrder] = useState<CustomerOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cancel state
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem(`customer_access_token_${storeHandle}`);
    if (!token) {
      router.replace(`/${storeHandle}/account/login`);
      return;
    }

    storefrontApi
      .getCustomerOrderDetail(storeHandle, token, orderId)
      .then((data) => setOrder(data))
      .catch((err) => {
        if (err instanceof Error && err.message.includes('401')) {
          localStorage.removeItem(`customer_access_token_${storeHandle}`);
          router.replace(`/${storeHandle}/account/login`);
          return;
        }
        setError(err instanceof Error ? err.message : 'Failed to load order');
      })
      .finally(() => setLoading(false));
  }, [storeHandle, orderId, router]);

  async function handleCancelOrder() {
    const token = localStorage.getItem(`customer_access_token_${storeHandle}`);
    if (!token || !order) return;
    setCancelLoading(true);
    setCancelError('');
    try {
      const result = await storefrontApi.cancelCustomerOrder(storeHandle, token, orderId, cancelReason || undefined);
      setOrder({ ...order, status: result.status });
      setShowCancelConfirm(false);
      setCancelReason('');
    } catch (e) {
      setCancelError(e instanceof Error ? e.message : 'Failed to cancel order');
    } finally {
      setCancelLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="py-12 flex justify-center">
        <svg className="h-6 w-6 animate-spin" style={{ color: 'var(--color-muted)' }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    );
  }

  if (error !== null || order === null) {
    return (
      <div>
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 mb-4">
          {error ?? 'Order not found.'}
        </div>
        <Link
          href={`/${storeHandle}/account/orders`}
          className="text-sm font-medium hover:opacity-70"
          style={{ color: 'var(--color-accent)' }}
        >
          ← Back to orders
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          href={`/${storeHandle}/account/orders`}
          className="text-sm hover:opacity-70 mb-3 inline-block"
          style={{ color: 'var(--color-muted)' }}
        >
          ← Orders
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold font-heading" style={{ color: 'var(--color-text)' }}>
              Order #{order.order_number}
            </h2>
            <StatusBadge status={order.status} />
          </div>
          {!NON_CANCELLABLE.includes(order.status) && !showCancelConfirm && (
            <button
              onClick={() => setShowCancelConfirm(true)}
              className="text-sm px-4 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 transition-colors"
            >
              Cancel Order
            </button>
          )}
        </div>
        <p className="text-sm mt-1" style={{ color: 'var(--color-muted)' }}>
          Placed {formatDate(order.created_at)}
        </p>
      </div>

      {/* Cancel confirmation */}
      {showCancelConfirm && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-3">
          <p className="text-sm font-medium text-red-700">Are you sure you want to cancel this order?</p>
          <textarea
            rows={2}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Reason for cancellation (optional)"
            className="w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-300"
          />
          {cancelError && <p className="text-xs text-red-600">{cancelError}</p>}
          <div className="flex gap-2">
            <button
              onClick={handleCancelOrder}
              disabled={cancelLoading}
              className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50"
            >
              {cancelLoading ? 'Cancelling…' : 'Yes, Cancel Order'}
            </button>
            <button
              onClick={() => { setShowCancelConfirm(false); setCancelReason(''); setCancelError(''); }}
              className="px-4 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50"
              style={{ borderColor: 'var(--color-muted)', color: 'var(--color-text)' }}
            >
              Keep Order
            </button>
          </div>
        </div>
      )}

      {/* Items */}
      <div className="rounded-lg border p-6" style={{ borderColor: 'var(--color-muted)' }}>
        <h3 className="font-semibold mb-4" style={{ color: 'var(--color-text)' }}>
          Items Ordered
        </h3>
        <div className="space-y-3">
          {order.line_items.map((item, i) => (
            <div key={i} className="flex justify-between text-sm">
              <span style={{ color: 'var(--color-text)' }}>
                {item.title}{' '}
                <span style={{ color: 'var(--color-muted)' }}>× {item.quantity}</span>
              </span>
              <span className="font-medium" style={{ color: 'var(--color-text)' }}>
                {order.currency === 'INR' ? '₹' : order.currency}{' '}
                {(parseFloat(item.price) * item.quantity).toFixed(2)}
              </span>
            </div>
          ))}
          <div
            className="border-t pt-3 flex justify-between font-semibold text-sm"
            style={{ borderColor: 'var(--color-muted)' }}
          >
            <span style={{ color: 'var(--color-text)' }}>Total</span>
            <span style={{ color: 'var(--color-text)' }}>
              {order.currency === 'INR' ? '₹' : order.currency} {order.total}
            </span>
          </div>
        </div>
      </div>

      {/* Shipping address + Payment */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="rounded-lg border p-6" style={{ borderColor: 'var(--color-muted)' }}>
          <h3 className="font-semibold mb-3" style={{ color: 'var(--color-text)' }}>
            Shipping Address
          </h3>
          {order.shipping_name ?? order.shipping_address1 ? (
            <div className="text-sm space-y-0.5" style={{ color: 'var(--color-muted)' }}>
              {order.shipping_name && <p>{order.shipping_name}</p>}
              {order.shipping_address1 && <p>{order.shipping_address1}</p>}
              {order.shipping_city && (
                <p>
                  {order.shipping_city}
                  {order.shipping_country_code ? `, ${order.shipping_country_code}` : ''}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--color-muted)' }}>No address on record</p>
          )}
        </div>

        <div className="rounded-lg border p-6" style={{ borderColor: 'var(--color-muted)' }}>
          <h3 className="font-semibold mb-3" style={{ color: 'var(--color-text)' }}>
            Payment Method
          </h3>
          {order.payment_method === 'cod' ? (
            <span className="inline-block rounded-full bg-amber-100 text-amber-700 px-3 py-0.5 text-xs font-semibold">
              Cash on Delivery
            </span>
          ) : (
            <span className="inline-block rounded-full bg-blue-100 text-blue-700 px-3 py-0.5 text-xs font-semibold">
              Card
            </span>
          )}
        </div>
      </div>

      {/* Tracking */}
      <div className="rounded-lg border p-6" style={{ borderColor: 'var(--color-muted)' }}>
        <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
          <span>🚚</span> Shipment
        </h3>

        {order.fulfillments.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
            Your order is being prepared.
          </p>
        ) : (
          <div className="space-y-5">
            {order.fulfillments.map((f) => (
              <div key={f.id} className="space-y-2 text-sm">
                {f.tracking_company !== null && (
                  <div className="flex gap-2">
                    <span className="w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>Carrier</span>
                    <span style={{ color: 'var(--color-text)' }}>{f.tracking_company}</span>
                  </div>
                )}
                {f.tracking_number !== null && (
                  <div className="flex gap-2">
                    <span className="w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>AWB</span>
                    <span style={{ color: 'var(--color-text)' }}>{f.tracking_number}</span>
                  </div>
                )}
                {f.tracking_url !== null && (
                  <div className="flex gap-2">
                    <span className="w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>Track</span>
                    <a
                      href={f.tracking_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2 hover:opacity-70"
                      style={{ color: 'var(--color-accent)' }}
                    >
                      Track on {f.tracking_company ?? 'carrier'} ↗
                    </a>
                  </div>
                )}
                {f.shipped_at !== null && (
                  <div className="flex gap-2">
                    <span className="w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>Shipped</span>
                    <span style={{ color: 'var(--color-text)' }}>{formatDate(f.shipped_at)}</span>
                  </div>
                )}
                {f.estimated_delivery_date !== null && (
                  <div className="flex gap-2">
                    <span className="w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>Est. Delivery</span>
                    <span style={{ color: 'var(--color-text)' }}>{formatDate(f.estimated_delivery_date)}</span>
                  </div>
                )}
                {f.delivered_at !== null && (
                  <div className="flex gap-2">
                    <span className="w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>Delivered</span>
                    <span style={{ color: 'var(--color-text)' }}>{formatDate(f.delivered_at)}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Timeline */}
      <div className="rounded-lg border p-6" style={{ borderColor: 'var(--color-muted)' }}>
        <h3 className="font-semibold mb-5 flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
          <span>📍</span> Order Timeline
        </h3>
        <ol className="space-y-4">
          {TIMELINE.map((step) => {
            const isDone = step.doneStatuses.includes(order.status);
            return (
              <li key={step.key} className="flex items-start gap-3">
                <div
                  className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    isDone ? 'bg-green-500 text-white' : 'border-2 bg-transparent'
                  }`}
                  style={isDone ? undefined : { borderColor: 'var(--color-muted)' }}
                >
                  {isDone ? '✓' : ''}
                </div>
                <span
                  className="text-sm"
                  style={{
                    color: isDone ? 'var(--color-text)' : 'var(--color-muted)',
                    fontWeight: isDone ? 500 : 400,
                  }}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
