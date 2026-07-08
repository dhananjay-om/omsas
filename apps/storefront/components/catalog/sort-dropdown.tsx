'use client';
import { useRouter, useSearchParams } from 'next/navigation';

const SORT_OPTIONS = [
  { label: 'Newest', value: 'newest' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
] as const;

interface Props {
  currentSort: string;
  storeHandle: string;
  collectionHandle: string;
}

export function SortDropdown({ currentSort, storeHandle, collectionHandle }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'newest') {
      params.delete('sort');
    } else {
      params.set('sort', value);
    }
    // Reset to page 1 whenever sort changes
    params.delete('page');
    const qs = params.toString();
    router.push(`/${storeHandle}/collections/${collectionHandle}${qs ? '?' + qs : ''}`);
  };

  return (
    <div className="flex items-center gap-2 shrink-0">
      <label
        htmlFor="sort-select"
        className="text-xs whitespace-nowrap"
        style={{ color: 'var(--color-muted)' }}
      >
        Sort by
      </label>
      <select
        id="sort-select"
        value={currentSort}
        onChange={(e) => handleChange(e.target.value)}
        className="border rounded px-3 py-2 text-sm cursor-pointer focus:outline-none focus:ring-2"
        style={{
          borderColor: 'var(--color-border, #e4e4e7)',
          color: 'var(--color-text)',
          backgroundColor: 'var(--color-background)',
          // ring color via box-shadow so it uses the primary token
          ['--tw-ring-color' as string]: 'var(--color-primary)',
        }}
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
