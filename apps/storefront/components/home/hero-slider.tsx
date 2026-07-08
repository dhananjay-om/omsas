'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import type { ThemeBanner } from '@/lib/theme';

interface HeroSliderProps {
  banners: ThemeBanner[];
  storeHandle: string;
}

/**
 * Full-bleed hero slider that escapes the layout's centered max-width container.
 *
 * The layout wraps page children in:
 *   <main style={{ maxWidth: 'var(--max-width)', margin: '0 auto', width: '100%' }} className="px-4">
 *
 * For a block inside that container:
 *   - 50% margin = half the content-box width of main
 *   - 50vw       = half the viewport width
 *   margin-left: calc(-50vw + 50%) pulls the element left to the viewport edge exactly,
 *   and width: 100vw fills the viewport exactly — no overflow, no horizontal scroll.
 */
const FULL_BLEED: React.CSSProperties = {
  width: '100vw',
  marginLeft: 'calc(-50vw + 50%)',
};

export function HeroSlider({ banners, storeHandle }: HeroSliderProps) {
  const activeBanners = banners.filter(b => b.is_active);
  const count = activeBanners.length;

  const [current, setCurrent] = useState(0);

  const advance = useCallback(() => {
    setCurrent(c => (c + 1) % count);
  }, [count]);

  useEffect(() => {
    if (count <= 1) return;
    const id = setInterval(advance, 5000);
    return () => clearInterval(id);
  }, [count, advance]);

  /* ── Empty state ── */
  if (count === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-5"
        style={{ ...FULL_BLEED, height: '400px', backgroundColor: 'var(--color-surface)' }}
      >
        <p className="text-lg font-medium" style={{ color: 'var(--color-text)' }}>
          Welcome to our store
        </p>
        <Link
          href={`/${storeHandle}/products`}
          className="inline-flex h-11 items-center justify-center px-8 rounded text-sm font-semibold text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          Shop Now
        </Link>
      </div>
    );
  }

  const banner = activeBanners[current]!;

  return (
    <div
      className="relative overflow-hidden aspect-[9/16] md:aspect-[16/7]"
      style={FULL_BLEED}
      role="region"
      aria-label="Hero banner slideshow"
    >
      {/* Slide layers — all rendered, only current visible */}
      {activeBanners.map((b, i) => (
        <div
          key={b.id}
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            opacity: i === current ? 1 : 0,
            zIndex: i === current ? 1 : 0,
          }}
          aria-hidden={i !== current}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={b.image_url}
            alt={b.title ?? ''}
            className="w-full h-full object-cover"
            loading={i === 0 ? 'eager' : 'lazy'}
          />
          {/* Dark overlay for text contrast */}
          <div
            className="absolute inset-0"
            style={{ backgroundColor: `rgba(0,0,0,${b.overlay_opacity ?? 0.38})` }}
          />
        </div>
      ))}

      {/* Text overlay — bottom-left */}
      <div className="absolute bottom-0 left-0 right-0 px-6 pb-14 md:px-16 md:pb-16 z-10 pointer-events-none">
        <div className="pointer-events-auto max-w-2xl">
          {banner.title && (
            <h2
              className="text-2xl md:text-5xl font-bold text-white mb-2 md:mb-3 text-balance"
              style={{ textShadow: '0 2px 16px rgba(0,0,0,0.6)' }}
            >
              {banner.title}
            </h2>
          )}
          {banner.subtitle && (
            <p
              className="text-sm md:text-lg text-white/90 mb-5 md:mb-7"
              style={{ textShadow: '0 1px 8px rgba(0,0,0,0.5)' }}
            >
              {banner.subtitle}
            </p>
          )}
          {banner.cta_text && (
            <a
              href={banner.cta_url ?? `/${storeHandle}/products`}
              className="inline-flex h-10 md:h-12 items-center justify-center px-6 md:px-8 text-sm font-semibold text-white rounded transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              {banner.cta_text}
            </a>
          )}
        </div>
      </div>

      {/* Prev / Next arrows — only with multiple banners */}
      {count > 1 && (
        <>
          <button
            onClick={() => setCurrent(c => (c - 1 + count) % count)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/40 transition-colors"
            style={{ backgroundColor: 'rgba(255,255,255,0.25)', backdropFilter: 'blur(4px)' }}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M12 5L7 10L12 15"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            onClick={() => setCurrent(c => (c + 1) % count)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/40 transition-colors"
            style={{ backgroundColor: 'rgba(255,255,255,0.25)', backdropFilter: 'blur(4px)' }}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M8 5L13 10L8 15"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </>
      )}

      {/* Dot indicators */}
      {count > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {activeBanners.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`rounded-full transition-all duration-300 ${
                i === current
                  ? 'w-6 h-2.5 bg-white'
                  : 'w-2.5 h-2.5 bg-white/50 hover:bg-white/75'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
