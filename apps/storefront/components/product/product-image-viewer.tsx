'use client';
import { useState } from 'react';

interface Props {
  media: Array<{ url: string; alt?: string }>;
  productName: string;
}

export function ProductImageViewer({ media, productName }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [wishlisted, setWishlisted] = useState(false);

  const active = media[activeIndex];

  function handleShare() {
    if (typeof window === 'undefined') return;
    if (navigator.share) {
      navigator.share({ title: productName, url: window.location.href }).catch(() => {});
    }
  }

  return (
    <div>
      {/* Main image */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm bg-gray-100">
        {active ? (
          <img
            src={active.url}
            alt={active.alt ?? productName}
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="h-full w-full flex items-center justify-center text-sm"
            style={{ color: 'var(--color-muted)' }}
          >
            No image available
          </div>
        )}

        {/* Wishlist button */}
        <button
          onClick={() => setWishlisted((w) => !w)}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white shadow flex items-center justify-center hover:scale-105 transition-transform"
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className="w-5 h-5"
            fill={wishlisted ? '#ef4444' : 'none'}
            stroke={wishlisted ? '#ef4444' : 'currentColor'}
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
        </button>

        {/* Share button */}
        <button
          onClick={handleShare}
          className="absolute top-14 right-3 w-9 h-9 rounded-full bg-white shadow flex items-center justify-center hover:scale-105 transition-transform"
          aria-label="Share product"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
            />
          </svg>
        </button>
      </div>

      {/* Thumbnail strip */}
      {media.length > 1 && (
        <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
          {media.map((m, i) => (
            <button
              key={i}
              onClick={() => setActiveIndex(i)}
              className="flex-shrink-0 w-16 h-16 rounded-sm overflow-hidden border-2 transition-colors"
              style={{
                borderColor:
                  activeIndex === i
                    ? 'var(--color-primary, #111)'
                    : 'var(--color-border, #e5e7eb)',
              }}
              aria-label={`View image ${i + 1}`}
            >
              <img
                src={m.url}
                alt={m.alt ?? `${productName} ${i + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
