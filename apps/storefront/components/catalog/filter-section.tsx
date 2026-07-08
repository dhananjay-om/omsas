'use client';
import { useState, type ReactNode } from 'react';

interface Props {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function FilterSection({ title, defaultOpen = true, children }: Props) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div
      className="border-b last:border-b-0"
      style={{ borderColor: 'var(--color-border, #e4e4e7)' }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between py-3 text-left group"
        aria-expanded={open}
      >
        <span
          className="text-[11px] font-semibold tracking-widest uppercase"
          style={{ color: 'var(--color-text)' }}
        >
          {title}
        </span>
        {/* Chevron */}
        <svg
          width="13"
          height="13"
          viewBox="0 0 13 13"
          fill="none"
          className="shrink-0 transition-transform duration-200"
          style={{
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            color: 'var(--color-muted)',
          }}
          aria-hidden="true"
        >
          <path
            d="M2.5 4.5l4 4 4-4"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <div className="pb-4">
          {children}
        </div>
      )}
    </div>
  );
}
