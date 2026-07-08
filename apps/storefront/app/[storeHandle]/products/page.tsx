import Link from 'next/link';
import { storefrontApi } from '@/lib/api';
import { ProductCard } from '@/components/product-card';

const LIMIT = 12;

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: { storeHandle: string };
  searchParams: { page?: string };
}) {
  const { storeHandle } = params;
  const page = Number(searchParams.page ?? '1');

  let result: Awaited<ReturnType<typeof storefrontApi.listProducts>> | null =
    null;
  let error = false;

  try {
    result = await storefrontApi.listProducts(storeHandle, {
      page,
      limit: LIMIT,
    });
  } catch {
    error = true;
  }

  const products = result?.data ?? [];
  const total = result?.meta.total ?? 0;
  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="py-12">
      <h1
        className="text-3xl font-bold font-heading mb-8"
        style={{ color: 'var(--color-text)' }}
      >
        All Products
      </h1>

      {error && (
        <p style={{ color: 'var(--color-muted)' }}>
          Unable to load products at this time.
        </p>
      )}

      {!error && products.length === 0 && (
        <div className="py-24 text-center">
          <p style={{ color: 'var(--color-muted)' }}>
            No products available yet.
          </p>
        </div>
      )}

      {products.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} storeHandle={storeHandle} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-12">
              {page > 1 && (
                <Link
                  href={`/${storeHandle}/products?page=${page - 1}`}
                  className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium hover:opacity-80"
                  style={{
                    borderColor: 'var(--color-muted)',
                    color: 'var(--color-text)',
                  }}
                >
                  Previous
                </Link>
              )}
              <span
                className="text-sm"
                style={{ color: 'var(--color-muted)' }}
              >
                Page {page} of {totalPages}
              </span>
              {page < totalPages && (
                <Link
                  href={`/${storeHandle}/products?page=${page + 1}`}
                  className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium hover:opacity-80"
                  style={{
                    borderColor: 'var(--color-muted)',
                    color: 'var(--color-text)',
                  }}
                >
                  Next
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
