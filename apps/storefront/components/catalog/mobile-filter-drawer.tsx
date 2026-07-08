'use client';
import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from 'react';
import type { StorefrontCollection } from '@/lib/api';
import { FilterSidebar, type FilterSidebarProps } from './filter-sidebar';

// ─── Drawer context ───────────────────────────────────────────────────────────

interface DrawerContextValue {
  open: boolean;
  setOpen: (v: boolean) => void;
}

const DrawerContext = createContext<DrawerContextValue>({
  open: false,
  setOpen: () => undefined,
});

/** Wrap the mobile button + drawer together with this provider. */
export function FilterDrawerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <DrawerContext.Provider value={{ open, setOpen }}>
      {children}
    </DrawerContext.Provider>
  );
}

// ─── Mobile filter button ─────────────────────────────────────────────────────

export function MobileFilterButton() {
  const { setOpen } = useContext(DrawerContext);
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="inline-flex items-center gap-2 px-4 py-2 border rounded-md text-sm font-medium"
      style={{
        borderColor: 'var(--color-border, #e4e4e7)',
        color: 'var(--color-text)',
        backgroundColor: 'var(--color-background)',
      }}
    >
      {/* Funnel / filter icon */}
      <svg
        width="15"
        height="15"
        viewBox="0 0 15 15"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M1.5 3h12M4 7.5h7M6.5 12h2"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
      Filters
    </button>
  );
}

// ─── Mobile filter drawer ─────────────────────────────────────────────────────

type DrawerProps = Omit<FilterSidebarProps, never> & {
  collections: StorefrontCollection[];
  currentHandle: string;
  searchParams: Record<string, string>;
  storeHandle: string;
};

export function MobileFilterDrawer({
  collections,
  currentHandle,
  searchParams,
  storeHandle,
}: DrawerProps) {
  const { open, setOpen } = useContext(DrawerContext);

  // Lock body scroll while drawer is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      {/* Sheet */}
      <div
        className="fixed bottom-0 inset-x-0 z-50 flex flex-col rounded-t-2xl"
        style={{
          backgroundColor: 'var(--color-background)',
          maxHeight: '80vh',
        }}
        role="dialog"
        aria-modal="true"
        aria-label="Filter products"
      >
        {/* Pull handle */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div
            className="w-10 h-1 rounded-full"
            style={{ backgroundColor: 'var(--color-border, #e4e4e7)' }}
          />
        </div>

        {/* Sheet header */}
        <div
          className="flex items-center justify-between px-5 py-3 shrink-0 border-b"
          style={{ borderColor: 'var(--color-border, #e4e4e7)' }}
        >
          <span
            className="font-semibold text-sm"
            style={{ color: 'var(--color-text)' }}
          >
            Filters
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 -mr-1 rounded"
            aria-label="Close filters"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4.5 4.5l9 9M13.5 4.5l-9 9"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* Scrollable filter content */}
        <div className="flex-1 overflow-y-auto px-5 py-2">
          <FilterSidebar
            collections={collections}
            currentHandle={currentHandle}
            searchParams={searchParams}
            storeHandle={storeHandle}
          />
        </div>

        {/* Apply button — sticks to bottom of sheet */}
        <div
          className="shrink-0 px-5 py-4 border-t"
          style={{
            borderColor: 'var(--color-border, #e4e4e7)',
            backgroundColor: 'var(--color-background)',
          }}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-full py-3 rounded-md text-sm font-semibold text-white"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            View results
          </button>
        </div>
      </div>
    </>
  );
}
