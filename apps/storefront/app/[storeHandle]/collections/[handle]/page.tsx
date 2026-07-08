import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { storefrontApi } from '@/lib/api';
import type { StorefrontProduct, StorefrontCollection } from '@/lib/api';
import { ProductCard } from '@/components/product-card';
import { SortDropdown } from '@/components/catalog/sort-dropdown';
import { FilterSidebar } from '@/components/catalog/filter-sidebar';
import {
  FilterDrawerProvider,
  MobileFilterButton,
  MobileFilterDrawer,
} from '@/components/catalog/mobile-filter-drawer';

// ─── Constants ────────────────────────────────────────────────────────────────

const LIMIT = 16;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Safely extract a single string value from a Next.js searchParam entry. */
function getString(
  sp: { [key: string]: string | string[] | undefined },
  key: string,
): string {
  const v = sp[key];
  if (Array.isArray(v)) return v[0] ?? '';
  return v ?? '';
}

/** Serialize searchParams into a plain Record for passing to client components. */
function serializeSearchParams(
  sp: { [key: string]: string | string[] | undefined },
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    if (typeof v === 'string') {
      result[k] = v;
    } else if (Array.isArray(v) && v[0] !== undefined) {
      result[k] = v[0];
    }
  }
  return result;
}

/** Build a page-navigation URL preserving all active filter/sort params. */
function buildPageUrl(
  storeHandle: string,
  collectionHandle: string,
  currentParams: Record<string, string>,
  targetPage: number,
): string {
  const params = new URLSearchParams(currentParams);
  if (targetPage <= 1) {
    params.delete('page');
  } else {
    params.set('page', String(targetPage));
  }
  const qs = params.toString();
  return `/${storeHandle}/collections/${collectionHandle}${qs ? '?' + qs : ''}`;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: { storeHandle: string; handle: string };
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const { storeHandle, handle } = params;

  // Parse params
  const page = Math.max(1, Number(getString(searchParams, 'page') || '1'));
  const sortBy = getString(searchParams, 'sort') || 'newest';
  const minPriceStr = getString(searchParams, 'min_price');
  const maxPriceStr = getString(searchParams, 'max_price');

  // Serialised for client components
  const clientParams = serializeSearchParams(searchParams);

  // ── Fetch data ──────────────────────────────────────────────────────────────
  let collection: StorefrontCollection | null = null;
  let productsResult: Awaited<
    ReturnType<typeof storefrontApi.listCollectionProducts>
  > | null = null;
  let collections: StorefrontCollection[] = [];

  try {
    [collection, productsResult, collections] = await Promise.all([
      storefrontApi.getCollection(storeHandle, handle),
      storefrontApi.listCollectionProducts(storeHandle, handle, {
        page,
        limit: LIMIT,
      }),
      // Sidebar category list — non-fatal if it fails
      storefrontApi
        .listCollections(storeHandle)
        .catch(() => [] as StorefrontCollection[]),
    ]);
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') {
      notFound();
    }
    notFound();
  }

  if (!collection) notFound();

  // ── Client-side filtering (applied on the fetched page) ────────────────────
  let products: StorefrontProduct[] = productsResult?.data ?? [];
  const apiTotal = productsResult?.meta.total ?? 0;

  // Price filter — use price_range.min as the comparison value
  const minPrice = parseFloat(minPriceStr);
  const maxPrice = parseFloat(maxPriceStr);

  if (!isNaN(minPrice)) {
    products = products.filter((p) => {
      if (!p.price_range) return true;
      return parseFloat(p.price_range.min) >= minPrice;
    });
  }
  if (!isNaN(maxPrice)) {
    products = products.filter((p) => {
      if (!p.price_range) return true;
      return parseFloat(p.price_range.min) <= maxPrice;
    });
  }

  // Sort (applied to the current page's fetched products)
  if (sortBy === 'price_asc') {
    products = [...products].sort((a, b) => {
      const ap = a.price_range ? parseFloat(a.price_range.min) : 0;
      const bp = b.price_range ? parseFloat(b.price_range.min) : 0;
      return ap - bp;
    });
  } else if (sortBy === 'price_desc') {
    products = [...products].sort((a, b) => {
      const ap = a.price_range ? parseFloat(a.price_range.min) : 0;
      const bp = b.price_range ? parseFloat(b.price_range.min) : 0;
      return bp - ap;
    });
  }

  const displayCount = products.length;
  const totalPages = Math.ceil(apiTotal / LIMIT);

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="py-6">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs mb-5"
        style={{ color: 'var(--color-muted)' }}
      >
        <Link
          href={`/${storeHandle}`}
          className="hover:underline underline-offset-2"
          style={{ color: 'var(--color-muted)' }}
        >
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/${storeHandle}/collections`}
          className="hover:underline underline-offset-2"
          style={{ color: 'var(--color-muted)' }}
        >
          Collections
        </Link>
        <span aria-hidden="true">/</span>
        <span style={{ color: 'var(--color-text)' }} aria-current="page">
          {collection.name}
        </span>
      </nav>

      {/* Title row ─ h1 left, sort dropdown right */}
      <div className="flex items-start justify-between gap-4 mb-1">
        <h1
          className="text-2xl font-bold font-heading leading-tight"
          style={{ color: 'var(--color-text)' }}
        >
          {collection.name}
        </h1>
        {/* SortDropdown uses useSearchParams → must be inside Suspense */}
        <Suspense fallback={null}>
          <SortDropdown
            currentSort={sortBy}
            storeHandle={storeHandle}
            collectionHandle={handle}
          />
        </Suspense>
      </div>

      {/* Showing count */}
      <p className="text-sm mb-6" style={{ color: 'var(--color-muted)' }}>
        {displayCount === 0
          ? 'No products found'
          : `Showing ${displayCount} ${displayCount === 1 ? 'product' : 'products'}`}
        {totalPages > 1 && ` · Page ${page} of ${totalPages}`}
      </p>

      {/* ── Main layout ──────────────────────────────────────────────────────── */}
      <FilterDrawerProvider>
        <div className="flex gap-7">
          {/* Sidebar — hidden on mobile */}
          <aside
            className="hidden lg:block shrink-0 border-r pr-6"
            style={{
              width: '260px',
              borderColor: 'var(--color-border, #e4e4e7)',
            }}
          >
            <FilterSidebar
              collections={collections}
              currentHandle={handle}
              searchParams={clientParams}
              storeHandle={storeHandle}
            />
          </aside>

          {/* Content area */}
          <main className="flex-1 min-w-0">
            {/* Mobile filter button */}
            <div className="lg:hidden mb-4">
              <MobileFilterButton />
            </div>

            {/* Empty state */}
            {products.length === 0 && (
              <div
                className="flex flex-col items-center justify-center py-24 text-center"
              >
                <svg
                  width="40"
                  height="40"
                  viewBox="0 0 40 40"
                  fill="none"
                  className="mb-4"
                  style={{ color: 'var(--color-border, #e4e4e7)' }}
                  aria-hidden="true"
                >
                  <rect
                    x="6"
                    y="6"
                    width="28"
                    height="28"
                    rx="4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M14 20h12M20 14v12"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
                <p
                  className="font-medium text-base mb-1"
                  style={{ color: 'var(--color-text)' }}
                >
                  No products match your filters
                </p>
                <p className="text-sm mb-4" style={{ color: 'var(--color-muted)' }}>
                  Try adjusting your price range or clearing the filters.
                </p>
                <Link
                  href={`/${storeHandle}/collections/${handle}`}
                  className="text-sm underline underline-offset-2"
                  style={{ color: 'var(--color-primary)' }}
                >
                  Clear all filters
                </Link>
              </div>
            )}

            {/* Product grid */}
            {products.length > 0 && (
              <>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                  {products.map((p) => (
                    <ProductCard key={p.id} product={p} storeHandle={storeHandle} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-3 mt-12">
                    {page > 1 && (
                      <Link
                        href={buildPageUrl(storeHandle, handle, clientParams, page - 1)}
                        className="inline-flex h-9 items-center justify-center rounded border px-4 text-sm font-medium transition-opacity hover:opacity-70"
                        style={{
                          borderColor: 'var(--color-border, #e4e4e7)',
                          color: 'var(--color-text)',
                          backgroundColor: 'var(--color-background)',
                        }}
                      >
                        ← Previous
                      </Link>
                    )}

                    <span
                      className="text-sm tabular-nums"
                      style={{ color: 'var(--color-muted)' }}
                    >
                      {page}&thinsp;/&thinsp;{totalPages}
                    </span>

                    {page < totalPages && (
                      <Link
                        href={buildPageUrl(storeHandle, handle, clientParams, page + 1)}
                        className="inline-flex h-9 items-center justify-center rounded border px-4 text-sm font-medium transition-opacity hover:opacity-70"
                        style={{
                          borderColor: 'var(--color-border, #e4e4e7)',
                          color: 'var(--color-text)',
                          backgroundColor: 'var(--color-background)',
                        }}
                      >
                        Next →
                      </Link>
                    )}
                  </div>
                )}
              </>
            )}
          </main>
        </div>

        {/* Mobile filter drawer — rendered outside the flex row so it overlays correctly */}
        <MobileFilterDrawer
          collections={collections}
          currentHandle={handle}
          searchParams={clientParams}
          storeHandle={storeHandle}
        />
      </FilterDrawerProvider>
    </div>
  );
}
