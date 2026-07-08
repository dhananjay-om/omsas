interface Props {
  productId: string;
  storeHandle: string;
}

const StarOutline = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    className="w-6 h-6"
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

export function ReviewsSection({ productId: _productId, storeHandle }: Props) {
  return (
    <section
      className="py-8 border-t"
      style={{ borderColor: 'var(--color-border, #e5e7eb)' }}
    >
      <h2
        className="text-lg font-semibold mb-6"
        style={{ color: 'var(--color-text)' }}
      >
        Customer Review
      </h2>
      <div className="flex flex-col items-center py-8 text-center">
        <div className="flex gap-1 mb-3" aria-label="No reviews yet">
          {Array.from({ length: 5 }).map((_, i) => (
            <StarOutline key={i} />
          ))}
        </div>
        <p className="text-sm mb-4" style={{ color: 'var(--color-muted)' }}>
          Be the first to review this product
        </p>
        <a
          href={`/${storeHandle}/account/login`}
          className="px-5 py-2 text-sm font-medium rounded border transition-colors hover:bg-gray-50"
          style={{
            borderColor: 'var(--color-border, #e5e7eb)',
            color: 'var(--color-text)',
          }}
        >
          Login to Write a Review
        </a>
      </div>
    </section>
  );
}
