interface Props {
  price: string;
  compareAtPrice: string | null;
  currency?: string;
}

function formatAmount(value: number, symbol: string): string {
  return `${symbol}${value.toLocaleString('en-IN')}`;
}

export function PriceDisplay({ price, compareAtPrice, currency = 'INR' }: Props) {
  const symbol = !currency || currency === 'INR' ? '₹' : currency;
  const p = parseFloat(price);
  const c = compareAtPrice ? parseFloat(compareAtPrice) : null;
  const discount = c !== null && c > p ? Math.round((1 - p / c) * 100) : null;

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 flex-wrap">
        <span
          className="text-2xl font-bold"
          style={{ color: 'var(--color-text)' }}
        >
          {formatAmount(p, symbol)}
        </span>
        {discount !== null && (
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">
            {discount}% OFF
          </span>
        )}
      </div>
      {c !== null && (
        <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
          MRP{' '}
          <span className="line-through">{formatAmount(c, symbol)}</span>
          {'  '}
          <span className="text-xs">Inclusive of all taxes</span>
        </p>
      )}
    </div>
  );
}
