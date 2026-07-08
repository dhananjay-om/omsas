'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import type { StorefrontProduct } from '@/lib/api';
import { ProductCard } from '@/components/product-card';

interface ProductCarouselProps {
  products: StorefrontProduct[];
  storeHandle: string;
  title?: string;
}

/**
 * Horizontal product carousel.
 * Desktop: 5 cards visible (each ~20% of container width) + prev/next arrows.
 * Mobile:  ~2.2 cards visible (each 45% width) with touch scroll.
 * Scrollbar is hidden cross-browser.
 */
export function ProductCarousel({
  products,
  storeHandle,
  title = 'New Arrivals',
}: ProductCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const syncScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 2);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // Initial check after paint
    syncScrollState();
    el.addEventListener('scroll', syncScrollState, { passive: true });
    // Re-check on resize
    const ro = new ResizeObserver(syncScrollState);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', syncScrollState);
      ro.disconnect();
    };
  }, [syncScrollState, products]);

  function scrollByCard(direction: 1 | -1) {
    const el = scrollRef.current;
    if (!el) return;
    // Scroll by one card width (1/5 of visible area on desktop)
    const cardWidth = el.clientWidth / 5;
    el.scrollBy({ left: direction * cardWidth, behavior: 'smooth' });
  }

  if (products.length === 0) return null;

  return (
    <section>
      {/* Section header */}
      <div className="flex items-baseline gap-4 mb-5">
        <h2
          className="text-xl md:text-2xl font-bold pb-1.5 border-b-2"
          style={{
            color: 'var(--color-text)',
            fontFamily: 'var(--font-heading, inherit)',
            borderColor: 'var(--color-primary)',
          }}
        >
          {title}
        </h2>
      </div>

      {/* Carousel wrapper — relative so arrows can be absolutely positioned */}
      <div className="relative">
        {/* Left arrow */}
        {canScrollLeft && (
          <button
            onClick={() => scrollByCard(-1)}
            aria-label="Scroll products left"
            className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full border shadow-sm transition-colors"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text)',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M10 3L5 8L10 13"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}

        {/* Scrollable row */}
        <div
          ref={scrollRef}
          className="flex gap-4 overflow-x-auto no-scrollbar"
        >
          {products.map(product => (
            <div
              key={product.id}
              /* Mobile: ~2.2 cards; Desktop md+: exactly 5 cards */
              className="flex-shrink-0 w-[45%] md:w-[calc(20%-0.8rem)]"
            >
              <ProductCard product={product} storeHandle={storeHandle} />
            </div>
          ))}
        </div>

        {/* Right arrow */}
        {canScrollRight && (
          <button
            onClick={() => scrollByCard(1)}
            aria-label="Scroll products right"
            className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full border shadow-sm transition-colors"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text)',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M6 3L11 8L6 13"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>
    </section>
  );
}
