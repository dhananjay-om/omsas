'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { storefrontApi, type CustomerOrder } from '@/lib/api';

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
  return status.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_STYLES[status] ?? 'bg-gray-100 text-gray-700';
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {statusLabel(status)}
    </span>
  );
}

export default function OrdersPage() {
  const params = useParams<{ storeHandle: string }>();
  const storeHandle = params.storeHandle;
  const router = useRouter();

  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem(`customer_access_token_${storeHandle}`);
    if (!token) {
      router.replace(`/${storeHandle}/account/login`);
      return;
    }

    storefrontApi
      .getCustomerOrders(storeHandle, token)
      .then((data) => setOrders(data))
      .catch((err) => {
        if (err instanceof Error && err.message.includes('401')) {
          localStorage.removeItem(`customer_access_token_${storeHandle}`);
          router.replace(`/${storeHandle}/account/login`);
          return;
        }
        setError(err instanceof Error ? err.message : 'Failed to load orders');
      })
      .finally(() => setLoading(false));
  }, [storeHandle, router]);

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

  if (error !== null) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-xl font-bold font-heading mb-6" style={{ color: 'var(--color-text)' }}>
        Orders
      </h2>

      {orders.length === 0 ? (
        <div
          className="rounded-lg border p-10 text-center"
          style={{ borderColor: 'var(--color-muted)' }}
        >
          <div className="text-4xl mb-3">📦</div>
          <p className="font-medium mb-1" style={{ color: 'var(--color-text)' }}>No orders yet</p>
          <p className="text-sm mb-6" style={{ color: 'var(--color-muted)' }}>
            When you place an order it will appear here.
          </p>
          <Link
            href={`/${storeHandle}/products`}
            className="inline-flex h-10 items-center rounded-md px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--color-accent)' }}
          >
            Browse products →
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border" style={{ borderColor: 'var(--color-muted)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--color-muted)' }}>
                {['Order', 'Date', 'Status', 'Items', 'Total', ''].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left font-semibold"
                    style={{ color: 'var(--color-muted)' }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="border-b last:border-0"
                  style={{ borderColor: 'var(--color-muted)' }}
                >
                  <td className="px-4 py-3 font-medium" style={{ color: 'var(--color-text)' }}>
                    #{order.order_number}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--color-muted)' }}>
                    {new Date(order.created_at).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-4 py-3" style={{ color: 'var(--color-muted)' }}>
                    {order.line_items.length === 1
                      ? `${order.line_items[0]!.title.slice(0, 24)}${order.line_items[0]!.title.length > 24 ? '…' : ''}`
                      : `${order.line_items.length} items`}
                  </td>
                  <td className="px-4 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--color-text)' }}>
                    {order.currency === 'INR' ? '₹' : order.currency} {order.total}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/${storeHandle}/account/orders/${order.id}`}
                      className="text-sm font-medium hover:opacity-70"
                      style={{ color: 'var(--color-accent)' }}
                    >
                      View →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
