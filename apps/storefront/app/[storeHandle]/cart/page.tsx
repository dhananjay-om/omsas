'use client';
import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { useParams } from 'next/navigation';

export default function CartPage() {
  const params = useParams<{ storeHandle: string }>();
  const storeHandle = params.storeHandle;
  const { items, removeItem, updateQuantity, total, count } = useCart();
  const cartTotal = total();
  const cartCount = count();

  if (cartCount === 0) {
    return (
      <div className="py-24 text-center">
        <h1
          className="text-2xl font-bold font-heading mb-4"
          style={{ color: 'var(--color-text)' }}
        >
          Your cart is empty
        </h1>
        <p className="mb-8" style={{ color: 'var(--color-muted)' }}>
          Add some products to get started.
        </p>
        <Link
          href={`/${storeHandle}/products`}
          className="inline-flex h-10 items-center justify-center rounded-md px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'var(--color-accent)' }}
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="py-12">
      <h1
        className="text-3xl font-bold font-heading mb-8"
        style={{ color: 'var(--color-text)' }}
      >
        Your Cart
      </h1>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-3">
        {/* Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div
              key={item.variantId}
              className="flex items-start gap-4 rounded-lg border p-4"
              style={{ borderColor: 'var(--color-muted)' }}
            >
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.productName}
                  className="h-20 w-20 rounded-md object-cover flex-shrink-0"
                />
              ) : (
                <div
                  className="h-20 w-20 rounded-md flex-shrink-0"
                  style={{ backgroundColor: '#f3f4f6' }}
                />
              )}
              <div className="flex-1 min-w-0">
                <h3
                  className="font-medium truncate"
                  style={{ color: 'var(--color-text)' }}
                >
                  {item.productName}
                </h3>
                {item.variantSku && (
                  <p
                    className="text-xs mt-0.5"
                    style={{ color: 'var(--color-muted)' }}
                  >
                    SKU: {item.variantSku}
                  </p>
                )}
                <p
                  className="text-sm font-semibold mt-1"
                  style={{ color: 'var(--color-text)' }}
                >
                  ${item.price}
                </p>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <div
                  className="flex items-center rounded-md border"
                  style={{ borderColor: 'var(--color-muted)' }}
                >
                  <button
                    onClick={() =>
                      updateQuantity(item.variantId, item.quantity - 1)
                    }
                    className="flex h-8 w-8 items-center justify-center text-sm hover:opacity-70"
                    style={{ color: 'var(--color-text)' }}
                  >
                    −
                  </button>
                  <span
                    className="flex h-8 w-8 items-center justify-center text-sm"
                    style={{ color: 'var(--color-text)' }}
                  >
                    {item.quantity}
                  </span>
                  <button
                    onClick={() =>
                      updateQuantity(item.variantId, item.quantity + 1)
                    }
                    className="flex h-8 w-8 items-center justify-center text-sm hover:opacity-70"
                    style={{ color: 'var(--color-text)' }}
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => removeItem(item.variantId)}
                  className="text-xs hover:opacity-70"
                  style={{ color: 'var(--color-muted)' }}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Order summary */}
        <div>
          <div
            className="rounded-lg border p-6 sticky top-24"
            style={{ borderColor: 'var(--color-muted)' }}
          >
            <h2
              className="text-lg font-semibold font-heading mb-4"
              style={{ color: 'var(--color-text)' }}
            >
              Order Summary
            </h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span style={{ color: 'var(--color-muted)' }}>
                  Subtotal ({cartCount} items)
                </span>
                <span style={{ color: 'var(--color-text)' }}>
                  ${cartTotal}
                </span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--color-muted)' }}>Shipping</span>
                <span style={{ color: 'var(--color-muted)' }}>
                  Calculated at checkout
                </span>
              </div>
              <div
                className="border-t pt-2 mt-2 flex justify-between font-semibold"
                style={{ borderColor: 'var(--color-muted)' }}
              >
                <span style={{ color: 'var(--color-text)' }}>Total</span>
                <span style={{ color: 'var(--color-text)' }}>
                  ${cartTotal}
                </span>
              </div>
            </div>
            <Link
              href={`/${storeHandle}/checkout`}
              className="mt-6 flex h-12 w-full items-center justify-center rounded-md text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--color-accent)' }}
            >
              Proceed to Checkout
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
