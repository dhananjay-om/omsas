'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Package, Palette, ShoppingBag, Store, TrendingUp, Users } from 'lucide-react';

import { Alert } from '@/components/ui/alert';
import { browserSdk, readAccessToken } from '@/lib/sdk';

interface StoreLite {
  id: string;
  name: string;
  handle: string;
  status: string;
}

interface Stats {
  revenue_this_month: number;
  orders_today: number;
  total_customers: number;
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-IN').format(n);
}

function DashboardContent() {
  const params = useSearchParams();
  const welcome = params.get('welcome') === '1';
  const [stores, setStores] = useState<StoreLite[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;
    const sdk = browserSdk(token);
    Promise.all([
      sdk.listStores().then((rows) => setStores(rows as StoreLite[])),
      sdk.getDashboardStats().then((s) => setStats(s)),
    ])
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const storeCount = stores.length;
  const activeCount = stores.filter((s) => s.status === 'active').length;

  return (
    <div className="space-y-6">
      {welcome ? (
        <Alert>Welcome aboard. We sent a verification link to your email.</Alert>
      ) : null}

      {/* Heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-0.5 text-sm text-gray-500">{today}</p>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="w-fit rounded-lg bg-orange-50 p-2">
            <TrendingUp className="h-5 w-5 text-orange-600" />
          </div>
          <p className="mt-3 text-xs text-gray-500">Revenue (this month)</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-gray-900">
            {loading ? '…' : `₹${fmt(stats?.revenue_this_month ?? 0)}`}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {!loading && (stats?.revenue_this_month ?? 0) === 0 ? 'No revenue yet' : 'This calendar month'}
          </p>
        </div>

        <Link href="/stores" className="rounded-xl border bg-white p-5 shadow-sm transition-colors hover:border-orange-200">
          <div className="w-fit rounded-lg bg-orange-50 p-2">
            <Store className="h-5 w-5 text-orange-600" />
          </div>
          <p className="mt-3 text-xs text-gray-500">Active Stores</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-gray-900">
            {loading ? '…' : storeCount}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {!loading && (storeCount === 0 ? 'Create your first store →' : `${activeCount} active`)}
          </p>
        </Link>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="w-fit rounded-lg bg-orange-50 p-2">
            <ShoppingBag className="h-5 w-5 text-orange-600" />
          </div>
          <p className="mt-3 text-xs text-gray-500">Orders Today</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-gray-900">
            {loading ? '…' : fmt(stats?.orders_today ?? 0)}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {!loading && (stats?.orders_today ?? 0) === 0 ? 'No orders today' : 'Across all stores'}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="w-fit rounded-lg bg-orange-50 p-2">
            <Users className="h-5 w-5 text-orange-600" />
          </div>
          <p className="mt-3 text-xs text-gray-500">Total Customers</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-gray-900">
            {loading ? '…' : fmt(stats?.total_customers ?? 0)}
          </p>
          <p className="mt-1 text-xs text-gray-400">Across all stores</p>
        </div>
      </div>

      {/* My Stores */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-700">My Stores</p>
          <Link href="/stores" className="text-xs text-orange-600 hover:underline">
            View all →
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl border bg-gray-50" />
            ))}
          </div>
        ) : stores.length === 0 ? (
          <Link
            href="/stores/new"
            className="flex items-center gap-4 rounded-xl border border-dashed border-orange-300 bg-orange-50 p-5 transition-colors hover:border-orange-500 hover:bg-orange-100"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-xl font-light text-white">
              +
            </div>
            <div>
              <p className="font-semibold text-orange-700">Create your first store</p>
              <p className="mt-0.5 text-xs text-orange-600">Add a storefront and start selling</p>
            </div>
          </Link>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {stores.map((store) => (
              <div key={store.id} className="overflow-hidden rounded-xl border bg-white shadow-sm">
                <div className="flex items-center gap-3 border-b p-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-600 text-sm font-bold text-white">
                    {store.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">{store.name}</p>
                    <p className="text-xs text-gray-400">{store.handle}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      store.status === 'active'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {store.status}
                  </span>
                </div>
                <div className="grid grid-cols-3 divide-x">
                  <Link
                    href={`/stores/${store.id}/orders`}
                    className="flex flex-col items-center py-2.5 text-xs text-gray-500 transition-colors hover:bg-orange-50 hover:text-orange-700"
                  >
                    <Package className="mb-0.5 h-3.5 w-3.5" />
                    Orders
                  </Link>
                  <Link
                    href={`/stores/${store.id}/products`}
                    className="flex flex-col items-center py-2.5 text-xs text-gray-500 transition-colors hover:bg-orange-50 hover:text-orange-700"
                  >
                    <ShoppingBag className="mb-0.5 h-3.5 w-3.5" />
                    Products
                  </Link>
                  <Link
                    href={`/stores/${store.id}/themes`}
                    className="flex flex-col items-center py-2.5 text-xs text-gray-500 transition-colors hover:bg-orange-50 hover:text-orange-700"
                  >
                    <Palette className="mb-0.5 h-3.5 w-3.5" />
                    Themes
                  </Link>
                </div>
              </div>
            ))}
            <Link
              href="/stores/new"
              className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-gray-200 p-5 text-sm text-gray-400 transition-colors hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600"
            >
              <span className="text-lg">+</span> Add store
            </Link>
          </div>
        )}
      </div>

      {/* Trial banner */}
      <div className="flex items-center justify-between rounded-xl border border-orange-200 bg-orange-50 px-5 py-4">
        <div>
          <p className="text-sm font-medium text-orange-900">You&apos;re on a free trial</p>
          <p className="mt-0.5 text-xs text-orange-700">
            Explore all features for 7 days, then choose a plan.
          </p>
        </div>
        <Link
          href="/billing"
          className="rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
        >
          View Plans →
        </Link>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-gray-400">Loading…</div>}>
      <DashboardContent />
    </Suspense>
  );
}
