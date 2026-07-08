'use client';
import { useState, useMemo } from 'react';
import { useCart } from '@/lib/cart';
import type { StorefrontProductDetail, StorefrontVariant } from '@/lib/api';
import { PriceDisplay } from './price-display';

interface Props {
  product: StorefrontProductDetail;
  storeHandle: string;
}

// Best-effort mapping of color names to CSS color values
const COLOR_MAP: Record<string, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#eab308',
  purple: '#a855f7',
  pink: '#ec4899',
  orange: '#f97316',
  black: '#000000',
  white: '#ffffff',
  gray: '#9ca3af',
  grey: '#9ca3af',
  brown: '#92400e',
  navy: '#1e3a8a',
  teal: '#14b8a6',
  indigo: '#6366f1',
  violet: '#7c3aed',
  beige: '#d4c5a9',
  maroon: '#7f1d1d',
  olive: '#65a30d',
  cyan: '#06b6d4',
  rose: '#f43f5e',
};

function isColorOption(name: string): boolean {
  return /colou?r|shade/i.test(name);
}

export function PurchaseControls({ product, storeHandle: _storeHandle }: Props) {
  const addItem = useCart((s) => s.addItem);

  const defaultSelections = Object.fromEntries(
    product.options.map((opt) => [opt.name, opt.values[0] ?? '']),
  );

  const [selections, setSelections] =
    useState<Record<string, string>>(defaultSelections);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);

  const selectedVariant: StorefrontVariant | undefined = useMemo(() => {
    if (product.options.length === 0) return product.variants[0];
    return product.variants.find((v) => {
      const vals = [v.options.option1, v.options.option2, v.options.option3];
      return product.options.every((opt, i) => vals[i] === selections[opt.name]);
    });
  }, [selections, product]);

  // Determine if a specific option value would yield an in-stock variant
  function isValueInStock(optionName: string, value: string): boolean {
    const test = { ...selections, [optionName]: value };
    const matched = product.variants.find((v) => {
      const vals = [v.options.option1, v.options.option2, v.options.option3];
      return product.options.every((opt, i) => vals[i] === test[opt.name]);
    });
    if (!matched) return true;
    if (!matched.track_inventory || matched.continue_selling_when_out) return true;
    return matched.inventory_quantity > 0;
  }

  const trackInventory = selectedVariant?.track_inventory ?? true;
  const continueSelling = selectedVariant?.continue_selling_when_out ?? false;
  const inventory = selectedVariant?.inventory_quantity ?? 0;
  // Out of stock only when inventory is tracked AND qty is 0 AND oversell not allowed
  const isOutOfStock = trackInventory && inventory <= 0 && !continueSelling;

  function handleSelect(optionName: string, value: string) {
    setSelections((prev) => ({ ...prev, [optionName]: value }));
    setAdded(false);
    setQty(1);
  }

  function handleAddToCart() {
    if (!selectedVariant || isOutOfStock) return;
    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      productName: product.name,
      variantSku: selectedVariant.sku ?? '',
      price: selectedVariant.price,
      imageUrl: product.media[0]?.url ?? null,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  const priceToShow =
    selectedVariant?.price ?? product.price_range?.min ?? '0';
  const compareToShow = selectedVariant?.compare_at_price ?? null;

  return (
    <div className="space-y-5">
      {/* Price */}
      <PriceDisplay price={priceToShow} compareAtPrice={compareToShow} />

      {/* Option selectors */}
      {product.options.map((option) => (
        <div key={option.name}>
          <p
            className="text-sm font-medium mb-2"
            style={{ color: 'var(--color-text)' }}
          >
            {option.name}:{' '}
            <span
              className="font-normal"
              style={{ color: 'var(--color-muted)' }}
            >
              {selections[option.name]}
            </span>
          </p>

          <div className="flex flex-wrap gap-2">
            {isColorOption(option.name)
              ? // Color swatches
                option.values.map((val) => {
                  const isSelected = selections[option.name] === val;
                  const inStock = isValueInStock(option.name, val);
                  const cssColor = COLOR_MAP[val.toLowerCase()];
                  return (
                    <button
                      key={val}
                      onClick={() => handleSelect(option.name, val)}
                      title={val}
                      aria-label={val}
                      className="relative w-6 h-6 rounded-full border-2 transition-all flex-shrink-0"
                      style={{
                        backgroundColor: cssColor ?? '#e5e7eb',
                        borderColor: isSelected
                          ? 'transparent'
                          : 'var(--color-border, #e5e7eb)',
                        boxShadow: isSelected
                          ? '0 0 0 2px #fff, 0 0 0 4px #111'
                          : undefined,
                        opacity: inStock ? 1 : 0.4,
                      }}
                    >
                      {!cssColor && (
                        <span
                          className="absolute inset-0 flex items-center justify-center text-[9px] font-medium leading-none"
                          style={{ color: 'var(--color-text)' }}
                        >
                          {val.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </button>
                  );
                })
              : // Pill chips
                option.values.map((val) => {
                  const isSelected = selections[option.name] === val;
                  const inStock = isValueInStock(option.name, val);
                  return (
                    <button
                      key={val}
                      onClick={() => handleSelect(option.name, val)}
                      className="px-3 py-1.5 text-sm border rounded transition-colors min-w-[40px] text-center"
                      style={{
                        backgroundColor: isSelected
                          ? 'var(--color-text, #111)'
                          : '#fff',
                        color: isSelected
                          ? '#fff'
                          : inStock
                            ? 'var(--color-text)'
                            : 'var(--color-muted)',
                        borderColor: isSelected ? 'transparent' : '#d1d5db',
                        textDecoration: inStock ? 'none' : 'line-through',
                        opacity: inStock ? 1 : 0.6,
                      }}
                    >
                      {val}
                    </button>
                  );
                })}
          </div>
        </div>
      ))}

      {/* Stock indicator */}
      {selectedVariant && (
        <p className="text-sm font-medium">
          {isOutOfStock ? (
            <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded">
              Out of Stock
            </span>
          ) : inventory <= 5 ? (
            <span className="text-amber-600">
              Only {inventory} item{inventory > 1 ? 's' : ''} left in Stock
            </span>
          ) : (
            <span className="text-green-600">In Stock</span>
          )}
        </p>
      )}

      {/* Quantity row */}
      <div className="flex items-center gap-3">
        <div
          className="flex items-center border rounded"
          style={{ borderColor: '#d1d5db' }}
        >
          <button
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
            className="w-9 h-10 flex items-center justify-center text-lg hover:bg-gray-50 transition-colors disabled:opacity-40"
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="w-10 text-center text-sm font-medium select-none">
            {qty}
          </span>
          <button
            onClick={() =>
              setQty((q) => Math.min(inventory > 0 ? inventory : 99, q + 1))
            }
            disabled={inventory > 0 && qty >= inventory}
            className="w-9 h-10 flex items-center justify-center text-lg hover:bg-gray-50 transition-colors disabled:opacity-40"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>

        {/* Wishlist */}
        <button
          onClick={() => setWishlisted((w) => !w)}
          className="h-10 px-3 border rounded flex items-center gap-1.5 text-sm hover:bg-gray-50 transition-colors"
          style={{
            borderColor: '#d1d5db',
            color: wishlisted ? '#ef4444' : 'var(--color-muted)',
          }}
          aria-label="Wishlist"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className="w-5 h-5"
            fill={wishlisted ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
        </button>
      </div>

      {/* Add to Cart */}
      <button
        onClick={handleAddToCart}
        disabled={isOutOfStock || !selectedVariant}
        className="w-full py-3 rounded text-sm font-semibold transition-colors flex items-center justify-center gap-2"
        style={{
          backgroundColor:
            isOutOfStock || !selectedVariant ? '#9ca3af' : '#111',
          color: '#fff',
          cursor:
            isOutOfStock || !selectedVariant ? 'not-allowed' : 'pointer',
        }}
      >
        {added ? (
          <>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
            Added!
          </>
        ) : isOutOfStock ? (
          'Out of Stock'
        ) : (
          'Add to Cart'
        )}
      </button>
    </div>
  );
}
