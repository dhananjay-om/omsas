'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { OrderListItem } from '@omsaas/shared-types';

function FulfillmentBadge({ order }: { order: OrderListItem }) {
  if (order.status === 'delivered') {
    return (
      <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium bg-emerald-100 text-emerald-700">
        Delivered
      </span>
    );
  }
  if (order.status === 'fulfilled') {
    return (
      <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700">
        Shipped
      </span>
    );
  }
  if (order.fulfilled_at) {
    return (
      <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-700">
        Partially Fulfilled
      </span>
    );
  }
  return (
    <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-700">
      Unfulfilled
    </span>
  );
}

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

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'authorized', label: 'Authorized' },
  { value: 'paid', label: 'Paid' },
  { value: 'fulfilled', label: 'Fulfilled' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'refunded', label: 'Refunded' },
];

const LIMIT = 25;

export default function OrdersPage() {
  const { id: storeId } = useParams<{ id: string }>();
  const router = useRouter();

  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [inputSearch, setInputSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    setLoading(true);
    setError(null);

    const client = browserSdk(token);
    client
      .listOrders(storeId, {
        status: statusFilter || undefined,
        search: appliedSearch || undefined,
        page,
        limit: LIMIT,
      })
      .then((result) => {
        setOrders(result.data);
        setTotal(result.meta.total);
      })
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load orders');
      })
      .finally(() => setLoading(false));
  }, [storeId, statusFilter, appliedSearch, page, router]);

  function handleStatusChange(value: string) {
    setStatusFilter(value);
    setPage(1);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAppliedSearch(inputSearch);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));
  const showPagination = total > LIMIT;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Orders</h1>
        <Link
          href={`/stores/${storeId}/orders/new`}
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          New Order
        </Link>
      </div>

      {error ? <Alert variant="destructive">{error}</Alert> : null}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <Input
            ref={searchInputRef}
            placeholder="Search by email or order #…"
            value={inputSearch}
            onChange={(e) => setInputSearch(e.target.value)}
            className="max-w-xs"
          />
          <Button type="submit" variant="outline" size="sm">
            Search
          </Button>
          {appliedSearch ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setInputSearch('');
                setAppliedSearch('');
                setPage(1);
              }}
            >
              Clear
            </Button>
          ) : null}
        </form>

        <select
          value={statusFilter}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : orders.length === 0 ? (
        <div className="rounded-lg border bg-card p-10 text-center">
          <p className="text-muted-foreground">
            {appliedSearch || statusFilter ? 'No orders match your filters.' : 'No orders yet.'}
          </p>
          {!appliedSearch && !statusFilter ? (
            <Link
              href={`/stores/${storeId}/orders/new`}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Create First Order
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Fulfillment</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium">
                      <Link
                        href={`/stores/${storeId}/orders/${order.id}`}
                        className="text-primary hover:underline"
                      >
                        #{order.order_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{order.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[order.status] ?? 'bg-gray-100 text-gray-700'}`}
                      >
                        {order.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <FulfillmentBadge order={order} />
                    </td>
                    <td className="px-4 py-3">
                      {(order as OrderListItem & { payment_method?: string }).payment_method === 'cod' ? (
                        <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium bg-orange-100 text-orange-700">
                          COD
                        </span>
                      ) : (
                        <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700">
                          Card
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {order.currency} {parseFloat(order.total).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(order.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {showPagination ? (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Showing {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} of {total} orders
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
