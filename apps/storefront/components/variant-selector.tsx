'use client';
import { useState } from 'react';
import { useCart } from '@/lib/cart';
import type { StorefrontProductDetail } from '@/lib/api';

interface Props {
  product: StorefrontProductDetail;
  storeHandle: string;
}

export function VariantSelector({ product, storeHandle: _storeHandle }: Props) {
  const addItem = useCart((s) => s.addItem);

  // Key selections by option name (e.g. "Size" → "M")
  const defaultSelections = Object.fromEntries(
    product.options.map((opt) => [opt.name, opt.values[0] ?? '']),
  );
  const [selections, setSelections] = useState<Record<string, string>>(defaultSelections);
  const [added, setAdded] = useState(false);

  // Match variant: API stores values in order as option1/option2/option3
  const selectedVariant = product.variants.find((v) => {
    const variantOptValues = [v.options.option1, v.options.option2, v.options.option3];
    return product.options.every((opt, i) => variantOptValues[i] === selections[opt.name]);
  });

  // If no options defined, fall back to the first variant
  const activeVariant = product.options.length === 0 ? product.variants[0] : selectedVariant;

  function handleSelect(optionName: string, value: string) {
    setSelections((prev) => ({ ...prev, [optionName]: value }));
    setAdded(false);
  }

  function handleAddToCart() {
    if (!activeVariant) return;
    addItem({
      variantId: activeVariant.id,
      productId: product.id,
      productName: product.name,
      variantSku: activeVariant.sku ?? '',
      price: activeVariant.price,
      imageUrl: product.media[0]?.url ?? null,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  const isOutOfStock = activeVariant !== undefined && activeVariant.inventory_quantity <= 0;

  return (
    <div className="space-y-4">
      {/* Option selectors */}
      {product.options.map((option) => (
        <div key={option.name}>
          <p className="text-sm font-medium mb-2" style={{ color: 'var(--color-text)' }}>
            {option.name}
          </p>
          <div className="flex flex-wrap gap-2">
            {option.values.map((val) => {
              const isSelected = selections[option.name] === val;
              return (
                <button
                  key={val}
                  onClick={() => handleSelect(option.name, val)}
                  className="px-4 py-2 rounded-md border text-sm font-medium transition-colors"
                  style={{
                    borderColor: isSelected ? 'var(--color-primary)' : 'var(--color-muted)',
                    backgroundColor: isSelected ? 'var(--color-primary)' : 'transparent',
                    color: isSelected ? '#ffffff' : 'var(--color-text)',
                  }}
                >
                  {val}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Price */}
      {activeVariant && (
        <p className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>
          ${activeVariant.price}
          {activeVariant.compare_at_price && (
            <span
              className="ml-2 text-base line-through font-normal"
              style={{ color: 'var(--color-muted)' }}
            >
              ${activeVariant.compare_at_price}
            </span>
          )}
        </p>
      )}

      {/* Add to cart */}
      <button
        onClick={handleAddToCart}
        disabled={!activeVariant || isOutOfStock}
        className="w-full h-12 rounded-md text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ backgroundColor: 'var(--color-accent)' }}
      >
        {added ? '✓ Added to cart!' : isOutOfStock ? 'Out of stock' : 'Add to Cart'}
      </button>
    </div>
  );
}
