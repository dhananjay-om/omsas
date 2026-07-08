'use client';

import Link from 'next/link';
import type { StorefrontProduct } from '@/lib/api';

interface Props {
  product: StorefrontProduct;
  storeHandle: string;
  className?: string;
}

function formatINR(value: string): string {
  return `₹${Number(value).toLocaleString('en-IN')}`;
}

export function ProductCard({ product, storeHandle, className = '' }: Props) {
  const img = product.media?.[0];
  const priceMin = product.price_range?.min;
  const compareMin = product.compare_at_price_range?.min;

  const hasDiscount =
    priceMin !== undefined &&
    compareMin !== undefined &&
    Number(compareMin) > Number(priceMin);

  const discountPct = hasDiscount
    ? Math.round((1 - Number(priceMin) / Number(compareMin!)) * 100)
    : null;

  return (
    <Link
      href={`/${storeHandle}/products/${product.handle}`}
      className={`group block rounded ${className}`}
      style={{ transition: 'box-shadow 300ms' }}
    >
      {/* ── Image container ── */}
      <div
        className="relative aspect-square w-full overflow-hidden rounded"
        style={{ backgroundColor: '#f9fafb' }}
      >
        {img ? (
          <img
            src={img.url}
            alt={img.alt ?? product.name}
            className="h-full w-full object-cover"
            style={{ transition: 'transform 300ms ease' }}
            onMouseEnter={(e) =>
              ((e.currentTarget as HTMLImageElement).style.transform =
                'scale(1.03)')
            }
            onMouseLeave={(e) =>
              ((e.currentTarget as HTMLImageElement).style.transform =
                'scale(1)')
            }
          />
        ) : (
          <div
            className="h-full w-full flex items-center justify-center text-xs"
            style={{ color: 'var(--color-muted, #666)' }}
          >
            No image
          </div>
        )}

        {/* ── Wishlist button ── */}
        <button
          type="button"
          aria-label="Add to wishlist"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className="absolute top-2 right-2 flex items-center justify-center w-8 h-8 rounded-full"
          style={{
            backgroundColor: '#ffffff',
            boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#888888"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
      </div>

      {/* ── Product info ── */}
      <div className="pt-2 pb-1">
        {/* Brand */}
        {product.brand ? (
          <p
            className="mb-0.5"
            style={{
              fontSize: '10px',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--color-muted, #666)',
              lineHeight: 1.4,
            }}
          >
            {product.brand}
          </p>
        ) : null}

        {/* Title */}
        <h3
          style={{
            fontSize: '14px',
            fontWeight: 500,
            lineHeight: 1.4,
            color: 'var(--color-text)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            marginBottom: '6px',
          }}
        >
          {product.name}
        </h3>

        {/* Price row */}
        {priceMin !== undefined ? (
          <div
            className="flex items-center flex-wrap"
            style={{ gap: '6px', rowGap: '2px' }}
          >
            {/* Sale price */}
            <span
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: 'var(--color-text)',
              }}
            >
              {formatINR(priceMin)}
            </span>

            {/* MRP strikethrough */}
            {hasDiscount && compareMin !== undefined ? (
              <span
                style={{
                  fontSize: '13px',
                  textDecoration: 'line-through',
                  color: '#999999',
                }}
              >
                {formatINR(compareMin)}
              </span>
            ) : null}

            {/* Discount chip */}
            {discountPct !== null ? (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '1px 6px',
                  borderRadius: '3px',
                  backgroundColor: '#e8f5e9',
                  color: '#2e7d32',
                }}
              >
                {discountPct}% OFF
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
