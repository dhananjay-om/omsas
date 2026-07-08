'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useParams } from 'next/navigation';
import Link from 'next/link';
import { storefrontApi, type StorefrontOrder } from '@/lib/api';

function OrderConfirmationContent() {
  const params = useParams<{ storeHandle: string }>();
  const searchParams = useSearchParams();
  const storeHandle = params.storeHandle;
  const orderId = searchParams.get('order_id');

  const [order, setOrder] = useState<StorefrontOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) {
      setError('No order ID provided');
      setLoading(false);
      return;
    }
    storefrontApi
      .getOrder(storeHandle, orderId)
      .then(setOrder)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [storeHandle, orderId]);

  if (loading) {
    return (
      <div className="py-24 text-center">
        <p style={{ color: 'var(--color-muted)' }}>Loading order…</p>
      </div>
    );
  }

  if (error !== null || order === null) {
    return (
      <div className="py-24 text-center">
        <p className="mb-6" style={{ color: 'var(--color-muted)' }}>
          Order not found or invalid link.
        </p>
        <Link
          href={`/${storeHandle}/products`}
          className="inline-flex h-10 items-center justify-center rounded-md px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'var(--color-accent)' }}
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="py-16 max-w-2xl mx-auto px-6">
      {/* Header */}
      <div className="text-center mb-10">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl"
          style={{ backgroundColor: '#dcfce7' }}
        >
          ✓
        </div>
        <h1
          className="text-3xl font-bold font-heading mb-2"
          style={{ color: 'var(--color-text)' }}
        >
          Order Placed!
        </h1>
        <p style={{ color: 'var(--color-muted)' }}>
          Order #{order.order_number}
        </p>
      </div>

      {/* Payment banner */}
      {order.payment_method === 'cod' && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-6 py-4 mb-6 text-center">
          <p className="font-medium text-amber-900">Cash on Delivery</p>
          <p className="text-sm text-amber-700 mt-1">
            Please keep ${order.total} ready when your order arrives.
          </p>
        </div>
      )}

      {/* Items */}
      <div
        className="rounded-lg border p-6 mb-6"
        style={{ borderColor: 'var(--color-muted)' }}
      >
        <h2
          className="font-semibold mb-4"
          style={{ color: 'var(--color-text)' }}
        >
          Items Ordered
        </h2>
        <div className="space-y-3">
          {order.line_items.map((item, i) => (
            <div key={i} className="flex justify-between text-sm">
              <div>
                <span style={{ color: 'var(--color-text)' }}>{item.title}</span>
                {item.variant_title !== null && (
                  <span style={{ color: 'var(--color-muted)' }}>
                    {' '}
                    — {item.variant_title}
                  </span>
                )}
                <span style={{ color: 'var(--color-muted)' }}>
                  {' '}
                  × {item.quantity}
                </span>
              </div>
              <span style={{ color: 'var(--color-text)' }}>
                ${(parseFloat(item.price) * item.quantity).toFixed(2)}
              </span>
            </div>
          ))}
          <div
            className="border-t pt-3 flex justify-between font-semibold"
            style={{ borderColor: 'var(--color-muted)' }}
          >
            <span style={{ color: 'var(--color-text)' }}>Total</span>
            <span style={{ color: 'var(--color-text)' }}>${order.total}</span>
          </div>
        </div>
      </div>

      {/* Delivery address */}
      {order.shipping_address1 !== null && (
        <div
          className="rounded-lg border p-6 mb-8"
          style={{ borderColor: 'var(--color-muted)' }}
        >
          <h2
            className="font-semibold mb-2"
            style={{ color: 'var(--color-text)' }}
          >
            Delivery To
          </h2>
          <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
            {order.shipping_name}
            <br />
            {order.shipping_address1}
            <br />
            {order.shipping_city}, {order.shipping_country_code}
          </p>
        </div>
      )}

      <div className="text-center">
        <Link
          href={`/${storeHandle}/products`}
          className="inline-flex h-12 items-center justify-center rounded-md px-8 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'var(--color-accent)' }}
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center">
          <p style={{ color: 'var(--color-muted)' }}>Loading…</p>
        </div>
      }
    >
      <OrderConfirmationContent />
    </Suspense>
  );
}
