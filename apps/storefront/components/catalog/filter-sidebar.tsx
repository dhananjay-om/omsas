'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { StorefrontCollection } from '@/lib/api';
import { FilterSection } from './filter-section';

// ─── Static filter options ────────────────────────────────────────────────────

const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'] as const;

const COLOR_OPTIONS = [
  { name: 'Black', value: 'black', hex: '#18181B' },
  { name: 'White', value: 'white', hex: '#FAFAFA' },
  { name: 'Red', value: 'red', hex: '#DC2626' },
  { name: 'Blue', value: 'blue', hex: '#2563EB' },
  { name: 'Navy', value: 'navy', hex: '#1E3A5F' },
  { name: 'Green', value: 'green', hex: '#16A34A' },
  { name: 'Yellow', value: 'yellow', hex: '#D97706' },
  { name: 'Pink', value: 'pink', hex: '#DB2777' },
  { name: 'Orange', value: 'orange', hex: '#EA580C' },
  { name: 'Purple', value: 'purple', hex: '#7C3AED' },
  { name: 'Grey', value: 'grey', hex: '#6B7280' },
  { name: 'Beige', value: 'beige', hex: '#D6C9B0' },
] as const;

const RATING_OPTIONS = [
  { label: '4 & above', value: '4' },
  { label: '3 & above', value: '3' },
  { label: '2 & above', value: '2' },
  { label: '1 & above', value: '1' },
] as const;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FilterSidebarProps {
  collections: StorefrontCollection[];
  currentHandle: string;
  searchParams: Record<string, string>;
  storeHandle: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill={filled ? '#F59E0B' : 'none'}
      stroke={filled ? '#F59E0B' : '#D1D5DB'}
      strokeWidth="0.8"
      aria-hidden="true"
    >
      <path d="M6 1l1.19 2.41 2.66.38-1.93 1.88.46 2.65L6 6.9l-2.38 1.25.46-2.65L2.15 3.79l2.66-.38L6 1z" />
    </svg>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export function FilterSidebar({
  collections,
  currentHandle,
  searchParams,
  storeHandle,
}: FilterSidebarProps) {
  const router = useRouter();

  // Local state for price inputs (applied only on "Go" click)
  const [minPrice, setMinPrice] = useState(searchParams['min_price'] ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams['max_price'] ?? '');

  // Derived active filter values from searchParams prop
  const activeSizes = (searchParams['sizes'] ?? '').split(',').filter(Boolean);
  const activeColors = (searchParams['colors'] ?? '').split(',').filter(Boolean);
  const activeRating = searchParams['min_rating'] ?? '';

  const hasActiveFilters = Boolean(
    searchParams['min_price'] ||
      searchParams['max_price'] ||
      searchParams['min_rating'] ||
      searchParams['sizes'] ||
      searchParams['colors'],
  );

  // Build a fresh URL, preserving all current params, then applying overrides
  const buildUrl = (overrides: Record<string, string | null>) => {
    const params = new URLSearchParams(
      Object.entries(searchParams).filter(([, v]) => v != null) as [string, string][],
    );
    for (const [k, v] of Object.entries(overrides)) {
      if (v === null || v === '') {
        params.delete(k);
      } else {
        params.set(k, v);
      }
    }
    params.delete('page'); // always reset to page 1 when filters change
    const qs = params.toString();
    return `/${storeHandle}/collections/${currentHandle}${qs ? '?' + qs : ''}`;
  };

  const navigate = (overrides: Record<string, string | null>) => {
    router.push(buildUrl(overrides));
  };

  const toggleArrayParam = (
    key: string,
    value: string,
    current: string[],
  ) => {
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    navigate({ [key]: next.length > 0 ? next.join(',') : null });
  };

  const applyPrice = () => {
    navigate({
      min_price: minPrice || null,
      max_price: maxPrice || null,
    });
  };

  const clearAll = () => {
    navigate({
      min_price: null,
      max_price: null,
      min_rating: null,
      sizes: null,
      colors: null,
    });
    setMinPrice('');
    setMaxPrice('');
  };

  return (
    <div>
      {/* Sidebar header */}
      <div className="flex items-center justify-between mb-3 pb-3 border-b" style={{ borderColor: 'var(--color-border, #e4e4e7)' }}>
        <span
          className="text-sm font-semibold"
          style={{ color: 'var(--color-text)' }}
        >
          Filters
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs underline underline-offset-2"
            style={{ color: 'var(--color-primary)' }}
          >
            Clear all
          </button>
        )}
      </div>

      {/* ── Categories ─────────────────────────────────────────────────────── */}
      {collections.length > 0 && (
        <FilterSection title="Categories" defaultOpen={true}>
          <ul className="space-y-1">
            {collections.map((col) => {
              const isActive = col.handle === currentHandle;
              return (
                <li key={col.id}>
                  <Link
                    href={`/${storeHandle}/collections/${col.handle}`}
                    className="flex items-center justify-between py-1 text-sm rounded-sm group"
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span
                      style={{
                        color: isActive ? 'var(--color-primary)' : 'var(--color-text)',
                        fontWeight: isActive ? '600' : '400',
                      }}
                    >
                      {col.name}
                    </span>
                    {col.products_count != null && (
                      <span
                        className="text-xs tabular-nums"
                        style={{ color: 'var(--color-muted)' }}
                      >
                        {col.products_count}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </FilterSection>
      )}

      {/* ── Price Range ─────────────────────────────────────────────────────── */}
      <FilterSection title="Price Range" defaultOpen={true}>
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {/* Min price */}
            <div className="relative flex-1">
              <span
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs select-none"
                style={{ color: 'var(--color-muted)' }}
              >
                ₹
              </span>
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyPrice()}
                className="w-full border rounded pl-6 pr-2 py-1.5 text-sm focus:outline-none"
                style={{
                  borderColor: 'var(--color-border, #e4e4e7)',
                  color: 'var(--color-text)',
                  backgroundColor: 'transparent',
                }}
                min={0}
              />
            </div>

            <span className="text-xs shrink-0" style={{ color: 'var(--color-muted)' }}>
              to
            </span>

            {/* Max price */}
            <div className="relative flex-1">
              <span
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs select-none"
                style={{ color: 'var(--color-muted)' }}
              >
                ₹
              </span>
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyPrice()}
                className="w-full border rounded pl-6 pr-2 py-1.5 text-sm focus:outline-none"
                style={{
                  borderColor: 'var(--color-border, #e4e4e7)',
                  color: 'var(--color-text)',
                  backgroundColor: 'transparent',
                }}
                min={0}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={applyPrice}
            className="w-full py-1.5 rounded text-xs font-semibold tracking-wide"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: '#fff',
            }}
          >
            Apply
          </button>
        </div>
      </FilterSection>

      {/* ── Customer Rating ─────────────────────────────────────────────────── */}
      <FilterSection title="Customer Rating" defaultOpen={false}>
        <ul className="space-y-2.5">
          {RATING_OPTIONS.map((opt) => {
            const isChecked = activeRating === opt.value;
            return (
              <li key={opt.value}>
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="radio"
                    name="min_rating"
                    value={opt.value}
                    checked={isChecked}
                    onChange={() =>
                      navigate({ min_rating: isChecked ? null : opt.value })
                    }
                    className="accent-primary w-3.5 h-3.5 shrink-0"
                  />
                  <span className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <StarIcon key={star} filled={star <= Number(opt.value)} />
                    ))}
                    <span
                      className="text-xs ml-1"
                      style={{ color: 'var(--color-muted)' }}
                    >
                      &amp; above
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </FilterSection>

      {/* ── Size ───────────────────────────────────────────────────────────── */}
      <FilterSection title="Size" defaultOpen={false}>
        <div className="flex flex-wrap gap-2">
          {SIZE_OPTIONS.map((size) => {
            const isActive = activeSizes.includes(size);
            return (
              <button
                key={size}
                type="button"
                onClick={() => toggleArrayParam('sizes', size, activeSizes)}
                className="px-2.5 py-1 text-xs border rounded font-medium transition-colors"
                style={{
                  borderColor: isActive
                    ? 'var(--color-primary)'
                    : 'var(--color-border, #e4e4e7)',
                  color: isActive ? '#fff' : 'var(--color-text)',
                  backgroundColor: isActive ? 'var(--color-primary)' : 'transparent',
                }}
                aria-pressed={isActive}
              >
                {size}
              </button>
            );
          })}
        </div>
      </FilterSection>

      {/* ── Color ──────────────────────────────────────────────────────────── */}
      <FilterSection title="Color" defaultOpen={false}>
        <div className="flex flex-wrap gap-2.5">
          {COLOR_OPTIONS.map((color) => {
            const isActive = activeColors.includes(color.value);
            const isLight =
              color.value === 'white' || color.value === 'beige' || color.value === 'yellow';
            return (
              <button
                key={color.value}
                type="button"
                onClick={() =>
                  toggleArrayParam('colors', color.value, activeColors)
                }
                title={color.name}
                aria-label={color.name}
                aria-pressed={isActive}
                className="relative w-7 h-7 rounded-full transition-all"
                style={{
                  backgroundColor: color.hex,
                  outline: isActive
                    ? '2.5px solid var(--color-primary)'
                    : '1.5px solid var(--color-border, #e4e4e7)',
                  outlineOffset: isActive ? '2px' : '0px',
                }}
              >
                {isActive && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 10 10"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M2 5l2 2 4-4"
                        stroke={isLight ? '#18181B' : '#fff'}
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </FilterSection>
    </div>
  );
}
