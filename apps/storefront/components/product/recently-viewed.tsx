'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import type { StorefrontProduct } from '@/lib/api';

interface Props {
  currentProductId: string;
  storeHandle: string;
}

const MAX_ITEMS = 8;
const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';

function storageKey(storeHandle: string): string {
  return `recently-viewed-${storeHandle}`;
}

export function RecentlyViewed({ currentProductId, storeHandle }: Props) {
  const [products, setProducts] = useState<StorefrontProduct[]>([]);

  useEffect(() => {
    const key = storageKey(storeHandle);

    // Read existing list, prepend current, dedupe, cap
    let ids: string[] = [];
    try {
      const raw = localStorage.getItem(key);
      ids = raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      ids = [];
    }

    const updated = [
      currentProductId,
      ...ids.filter((id) => id !== currentProductId),
    ].slice(0, MAX_ITEMS);

    try {
      localStorage.setItem(key, JSON.stringify(updated));
    } catch {
      // storage quota — ignore
    }

    // Fetch products excluding the current one
    const toFetch = updated.filter((id) => id !== currentProductId);
    if (toFetch.length === 0) return;

    void Promise.allSettled(
      toFetch.map((id) =>
        fetch(
          `${API_BASE}/api/storefront/v1/${storeHandle}/products/${id}`,
          { cache: 'no-store' },
        )
          .then((r) =>
            r.ok
              ? (r.json() as Promise<{ data: StorefrontProduct }>)
              : null,
          )
          .then((json) => json?.data ?? null),
      ),
    ).then((results) => {
      const fetched = results
        .filter(
          (r): r is PromiseFulfilledResult<StorefrontProduct | null> =>
            r.status === 'fulfilled',
        )
        .map((r) => r.value)
        .filter((p): p is StorefrontProduct => p !== null);
      setProducts(fetched);
    });
  }, [currentProductId, storeHandle]);

  // Only render when there are at least 2 products to show (excluding current)
  if (products.length < 2) return null;

  return (
    <section className="py-8">
      <h2
        className="text-lg font-semibold mb-4"
        style={{ color: 'var(--color-text)' }}
      >
        Recently Viewed
      </h2>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {products.map((product) => {
          const img = product.media?.[0]?.url;
          const price = product.price_range?.min;
          return (
            <Link
              key={product.id}
              href={`/${storeHandle}/products/${product.handle}`}
              className="flex-shrink-0 w-36 group block"
            >
              <div
                className="w-36 h-36 rounded overflow-hidden bg-gray-100 mb-2 border"
                style={{ borderColor: 'var(--color-border, #e5e7eb)' }}
              >
                {img ? (
                  <img
                    src={img}
                    alt={product.media[0]?.alt ?? product.name}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div
                    className="h-full w-full flex items-center justify-center text-xs"
                    style={{ color: 'var(--color-muted)' }}
                  >
                    No image
                  </div>
                )}
              </div>
              <p
                className="text-xs font-medium truncate"
                style={{ color: 'var(--color-text)' }}
              >
                {product.name}
              </p>
              {price && (
                <p
                  className="text-xs mt-0.5"
                  style={{ color: 'var(--color-muted)' }}
                >
                  ₹{parseFloat(price).toLocaleString('en-IN')}
                </p>
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
