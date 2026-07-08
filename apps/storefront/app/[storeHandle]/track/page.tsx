'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { storefrontApi, type PublicTrackingResult } from '@/lib/api';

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

function statusLabel(status: string): string {
  return status
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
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
    label: 'Order placed',
    doneStatuses: [
      'confirmed',
      'authorized',
      'paid',
      'fulfilled',
      'shipped',
      'out_for_delivery',
      'delivered',
    ],
  },
  {
    key: 'confirmed',
    label: 'Payment confirmed',
    doneStatuses: [
      'authorized',
      'paid',
      'fulfilled',
      'shipped',
      'out_for_delivery',
      'delivered',
    ],
  },
  {
    key: 'shipped',
    label: 'Shipped',
    doneStatuses: ['shipped', 'out_for_delivery', 'delivered'],
  },
  {
    key: 'out_for_delivery',
    label: 'Out for delivery',
    doneStatuses: ['out_for_delivery', 'delivered'],
  },
  {
    key: 'delivered',
    label: 'Delivered',
    doneStatuses: ['delivered'],
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// ─── Results card ────────────────────────────────────────────────────────────

function TrackingResult({ result }: { result: PublicTrackingResult }) {
  return (
    <div className="mt-8 space-y-6">
      {/* Order header */}
      <div
        className="rounded-lg border p-6"
        style={{ borderColor: 'var(--color-muted)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-1">
          <h2
            className="text-xl font-bold font-heading"
            style={{ color: 'var(--color-text)' }}
          >
            Order #{result.order_number}
          </h2>
          <StatusBadge status={result.status} />
        </div>
        <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
          Placed: {formatDate(result.created_at)}
        </p>
      </div>

      {/* Items */}
      <div
        className="rounded-lg border p-6"
        style={{ borderColor: 'var(--color-muted)' }}
      >
        <h3
          className="font-semibold mb-4 flex items-center gap-2"
          style={{ color: 'var(--color-text)' }}
        >
          <span>📦</span> Items Ordered
        </h3>
        <div className="space-y-3">
          {result.line_items.map((item, i) => (
            <div key={i} className="flex justify-between text-sm">
              <div>
                <span style={{ color: 'var(--color-text)' }}>{item.title}</span>
                {item.variant_title !== null && (
                  <span style={{ color: 'var(--color-muted)' }}>
                    {' '}({item.variant_title})
                  </span>
                )}
                <span style={{ color: 'var(--color-muted)' }}>
                  {' '}× {item.quantity}
                </span>
              </div>
              <span className="font-medium" style={{ color: 'var(--color-text)' }}>
                {result.currency === 'INR' ? '₹' : result.currency}{' '}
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
              {result.currency === 'INR' ? '₹' : result.currency} {result.total}
            </span>
          </div>
        </div>
      </div>

      {/* Shipment */}
      <div
        className="rounded-lg border p-6"
        style={{ borderColor: 'var(--color-muted)' }}
      >
        <h3
          className="font-semibold mb-4 flex items-center gap-2"
          style={{ color: 'var(--color-text)' }}
        >
          <span>🚚</span> Shipment
        </h3>

        {result.fulfillments.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
            Your order is being prepared.
          </p>
        ) : (
          <div className="space-y-5">
            {result.fulfillments.map((f) => (
              <div key={f.id} className="space-y-2 text-sm">
                {f.tracking_company !== null && (
                  <div className="flex gap-2">
                    <span className="w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>
                      Carrier
                    </span>
                    <span style={{ color: 'var(--color-text)' }}>{f.tracking_company}</span>
                  </div>
                )}
                {f.tracking_number !== null && (
                  <div className="flex gap-2">
                    <span className="w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>
                      AWB
                    </span>
                    <span style={{ color: 'var(--color-text)' }}>{f.tracking_number}</span>
                  </div>
                )}
                {f.tracking_url !== null && (
                  <div className="flex gap-2">
                    <span className="w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>
                      Track
                    </span>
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
                    <span className="w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>
                      Shipped
                    </span>
                    <span style={{ color: 'var(--color-text)' }}>{formatDate(f.shipped_at)}</span>
                  </div>
                )}
                {f.estimated_delivery_date !== null && (
                  <div className="flex gap-2">
                    <span className="w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>
                      Est. Delivery
                    </span>
                    <span style={{ color: 'var(--color-text)' }}>
                      {formatDate(f.estimated_delivery_date)}
                    </span>
                  </div>
                )}
                {f.delivered_at !== null && (
                  <div className="flex gap-2">
                    <span className="w-28 shrink-0" style={{ color: 'var(--color-muted)' }}>
                      Delivered
                    </span>
                    <span style={{ color: 'var(--color-text)' }}>{formatDate(f.delivered_at)}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Timeline */}
      <div
        className="rounded-lg border p-6"
        style={{ borderColor: 'var(--color-muted)' }}
      >
        <h3
          className="font-semibold mb-5 flex items-center gap-2"
          style={{ color: 'var(--color-text)' }}
        >
          <span>📍</span> Order Timeline
        </h3>
        <ol className="space-y-4">
          {TIMELINE.map((step) => {
            const isDone = step.doneStatuses.includes(result.status);
            return (
              <li key={step.key} className="flex items-start gap-3">
                <div
                  className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    isDone
                      ? 'bg-green-500 text-white'
                      : 'border-2 bg-transparent'
                  }`}
                  style={
                    isDone
                      ? undefined
                      : { borderColor: 'var(--color-muted)' }
                  }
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

// ─── Page ────────────────────────────────────────────────────────────────────

export default function TrackOrderPage() {
  const params = useParams();
  const storeHandle = params.storeHandle as string;

  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicTrackingResult | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedOrder = orderNumber.trim();
    const trimmedEmail = email.trim();

    if (!trimmedOrder || !trimmedEmail) {
      setError('Please enter both your order number and email address.');
      return;
    }

    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const data = await storefrontApi.trackOrder(storeHandle, trimmedOrder, trimmedEmail);
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Order not found. Please check your order number and email.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="py-12 max-w-xl mx-auto px-4">
      <h1
        className="text-3xl font-bold font-heading mb-2"
        style={{ color: 'var(--color-text)' }}
      >
        Track Your Order
      </h1>
      <p className="text-sm mb-8" style={{ color: 'var(--color-muted)' }}>
        Enter your order number and the email you used at checkout.
      </p>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-lg border p-6 space-y-5"
        style={{ borderColor: 'var(--color-muted)' }}
        noValidate
      >
        {/* Order Number */}
        <div>
          <label
            htmlFor="orderNumber"
            className="block text-sm font-medium mb-1"
            style={{ color: 'var(--color-text)' }}
          >
            Order Number
            <span className="ml-0.5" style={{ color: 'var(--color-accent)' }}>
              *
            </span>
          </label>
          <input
            id="orderNumber"
            type="text"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="e.g. 1001"
            className="w-full h-10 rounded-md border px-3 text-sm outline-none focus:ring-2 focus:ring-offset-1"
            style={{
              borderColor: 'var(--color-muted)',
              color: 'var(--color-text)',
              backgroundColor: 'transparent',
            }}
          />
        </div>

        {/* Email */}
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium mb-1"
            style={{ color: 'var(--color-text)' }}
          >
            Email Address
            <span className="ml-0.5" style={{ color: 'var(--color-accent)' }}>
              *
            </span>
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full h-10 rounded-md border px-3 text-sm outline-none focus:ring-2 focus:ring-offset-1"
            style={{
              borderColor: 'var(--color-muted)',
              color: 'var(--color-text)',
              backgroundColor: 'transparent',
            }}
          />
        </div>

        {/* Error */}
        {error !== null && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 rounded-md text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          style={{ backgroundColor: 'var(--color-accent)' }}
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg
                className="h-4 w-4 animate-spin"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Tracking…
            </span>
          ) : (
            'Track Order →'
          )}
        </button>
      </form>

      {result !== null && <TrackingResult result={result} />}
    </div>
  );
}
