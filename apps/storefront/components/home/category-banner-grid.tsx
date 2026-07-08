import Link from 'next/link';
import type { StorefrontCollection } from '@/lib/api';

interface CategoryBannerGridProps {
  collections: StorefrontCollection[];
  storeHandle: string;
}

/**
 * Server Component — 2-column grid of collection banners.
 * Each card shows a full-bleed image (or solid fallback) with the
 * collection name in a gradient overlay at the bottom.
 */
export function CategoryBannerGrid({ collections, storeHandle }: CategoryBannerGridProps) {
  if (collections.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-4">
      {collections.map(col => (
        <Link
          key={col.id}
          href={`/${storeHandle}/collections/${col.handle}`}
          className="group relative block h-48 md:h-64 overflow-hidden"
        >
          {col.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={col.image_url}
              alt={col.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            /* Fallback when no image */
            <div
              className="w-full h-full flex items-center justify-center"
              style={{ backgroundColor: 'var(--color-surface)' }}
            >
              <span className="text-base font-semibold" style={{ color: 'var(--color-muted)' }}>
                {col.name}
              </span>
            </div>
          )}

          {/* Gradient overlay — always rendered so text is legible on any image */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />

          {/* Collection name at bottom */}
          <div className="absolute bottom-0 left-0 right-0 px-4 pb-3 md:px-5 md:pb-4">
            <span className="block text-sm md:text-base font-semibold text-white leading-tight">
              {col.name}
            </span>
            {col.products_count !== undefined && col.products_count > 0 && (
              <span className="text-xs text-white/75">
                {col.products_count} {col.products_count === 1 ? 'item' : 'items'}
              </span>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
}
