import { notFound } from 'next/navigation';
import Link from 'next/link';
import { storefrontApi } from '@/lib/api';
import { ProductImageViewer } from '@/components/product/product-image-viewer';
import { PurchaseControls } from '@/components/product/purchase-controls';
import { ShareRow } from '@/components/product/share-row';
import { PincodeChecker } from '@/components/product/pincode-checker';
import { ProductAccordion } from '@/components/product/product-accordion';
import { RecentlyViewed } from '@/components/product/recently-viewed';
import { ReviewsSection } from '@/components/product/reviews-section';
import { ProductCard } from '@/components/product-card';

const StarOutlineSmall = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    className="w-4 h-4"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    style={{ color: '#d1d5db' }}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
    />
  </svg>
);

export default async function ProductDetailPage({
  params,
}: {
  params: { storeHandle: string; handle: string };
}) {
  const { storeHandle, handle } = params;

  let product: Awaited<ReturnType<typeof storefrontApi.getProduct>> | null =
    null;

  try {
    product = await storefrontApi.getProduct(storeHandle, handle);
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') notFound();
    notFound();
  }

  if (!product) notFound();

  // Fetch related products (best-effort, non-blocking failure)
  let relatedProducts: Awaited<
    ReturnType<typeof storefrontApi.listProducts>
  >['data'] = [];
  try {
    const result = await storefrontApi.listProducts(storeHandle, { limit: 5 });
    relatedProducts = result.data
      .filter((p) => p.id !== product!.id)
      .slice(0, 4);
  } catch {
    // Non-critical — render without related products
  }

  const firstVariant = product.variants[0];

  // Features list from metadata (if present)
  const features = Array.isArray(product.metadata?.features)
    ? (product.metadata.features as unknown[]).filter(
        (f): f is string => typeof f === 'string',
      )
    : null;

  const accordionItems = [
    {
      title: 'Product Details',
      content:
        'Refer to product packaging for complete care instructions and pack contents.',
    },
    {
      title: 'Know Your Product',
      content: product.description ?? 'No additional information available.',
    },
  ];

  return (
    <div
      className="mx-auto px-4 py-6"
      style={{ maxWidth: 'var(--max-width, 1280px)' }}
    >
      {/* Breadcrumb */}
      <nav
        className="flex items-center gap-1.5 text-xs mb-6"
        aria-label="Breadcrumb"
        style={{ color: 'var(--color-muted)' }}
      >
        <Link href={`/${storeHandle}`} className="hover:underline">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/${storeHandle}/products`}
          className="hover:underline"
        >
          Products
        </Link>
        <span aria-hidden="true">/</span>
        <span
          className="truncate max-w-[200px]"
          style={{ color: 'var(--color-text)' }}
        >
          {product.name}
        </span>
      </nav>

      {/* Main two-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        {/* Left: image viewer */}
        <ProductImageViewer
          media={product.media}
          productName={product.name}
        />

        {/* Right: product info */}
        <div className="space-y-4">
          <h1
            className="text-2xl font-bold leading-snug"
            style={{ color: 'var(--color-text)' }}
          >
            {product.name}
          </h1>

          {/* Rating stub */}
          <div
            className="flex items-center gap-1.5 text-sm"
            style={{ color: '#9ca3af' }}
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <StarOutlineSmall key={i} />
            ))}
            <span className="ml-1">Be the first to review this product</span>
          </div>

          {/* SKU + Brand */}
          <div className="space-y-0.5">
            {firstVariant?.sku && (
              <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                SKU: {firstVariant.sku}
              </p>
            )}
            {product.brand && (
              <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                Brand:{' '}
                <span style={{ color: 'var(--color-text)' }}>
                  {product.brand}
                </span>
              </p>
            )}
          </div>

          {/* Purchase controls (price + options + qty + add to cart) */}
          <PurchaseControls product={product} storeHandle={storeHandle} />

          {/* Social share */}
          <ShareRow />

          {/* Features list */}
          {features && features.length > 0 && (
            <div>
              <p
                className="text-sm font-medium mb-2"
                style={{ color: 'var(--color-text)' }}
              >
                Key Features
              </p>
              <ol className="space-y-1">
                {features.map((feat, i) => (
                  <li
                    key={i}
                    className="flex gap-2 text-sm"
                    style={{ color: 'var(--color-muted)' }}
                  >
                    <span
                      className="font-semibold flex-shrink-0"
                      style={{ color: 'var(--color-text)' }}
                    >
                      {i + 1}.
                    </span>
                    {feat}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Pincode delivery check */}
          <PincodeChecker />

          {/* Accordion: product details + description */}
          <ProductAccordion items={accordionItems} />
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-12">
          <h2
            className="text-lg font-semibold mb-4"
            style={{ color: 'var(--color-text)' }}
          >
            Related Products
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {relatedProducts.map((p) => (
              <div key={p.id} className="flex-shrink-0 w-48">
                <ProductCard product={p} storeHandle={storeHandle} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed (client component — reads localStorage) */}
      <RecentlyViewed
        currentProductId={product.id}
        storeHandle={storeHandle}
      />

      {/* Reviews (static empty state for Phase 21) */}
      <ReviewsSection productId={product.id} storeHandle={storeHandle} />
    </div>
  );
}
