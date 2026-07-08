'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/lib/cart';
import type { StoreThemeConfig } from '@/lib/theme';

interface Props {
  storeHandle: string;
  headerStyle: 'sticky' | 'fixed';
  themeConfig: StoreThemeConfig | null;
}

export function StorefrontHeader({ storeHandle, headerStyle, themeConfig }: Props) {
  const count = useCart((s) => s.count());
  const [mounted, setMounted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const header = themeConfig?.settings?.header;
  const logoUrl = header?.logo_url ?? null;
  const logoWidth = header?.logo_width ?? 120;
  const showSearch = true; // always show — store admin controls visibility via Customize

  useEffect(() => {
    // Rehydrate cart from localStorage AFTER first render to avoid hydration mismatch
    useCart.persist.rehydrate();
    setMounted(true);
    const token = localStorage.getItem(`customer_access_token_${storeHandle}`);
    setIsLoggedIn(Boolean(token));
  }, [storeHandle]);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      router.push(`/${storeHandle}/products?q=${encodeURIComponent(q)}`);
    }
  };

  const openMobileNav = () => {
    window.dispatchEvent(new CustomEvent('open-mobile-nav'));
  };

  const positionClass = headerStyle === 'sticky' ? 'sticky top-0 z-30' : 'relative';

  return (
    <header
      className={`w-full border-b ${positionClass}`}
      style={{
        backgroundColor: 'var(--color-background)',
        borderColor: 'var(--color-border, #e5e5e5)',
      }}
    >
      <div
        className="flex items-center h-16 px-4 gap-3"
        style={{ maxWidth: 'var(--max-width, 1200px)', margin: '0 auto' }}
      >
        {/* LEFT: hamburger + logo */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Hamburger — mobile only */}
          <button
            type="button"
            onClick={openMobileNav}
            className="flex items-center justify-center w-9 h-9 rounded-md transition-colors hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ color: 'var(--color-text)' }}
            aria-label="Open navigation menu"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="w-5 h-5"
              aria-hidden="true"
            >
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          {/* Logo */}
          <Link
            href={`/${storeHandle}`}
            className="flex items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded"
            aria-label="Go to homepage"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Store logo"
                className="h-8 w-auto object-contain block"
                style={{ maxWidth: `${logoWidth}px` }}
              />
            ) : (
              <span
                className="text-lg font-bold tracking-tight leading-none"
                style={{
                  color: 'var(--color-primary)',
                  fontFamily: 'var(--font-heading, inherit)',
                }}
              >
                Store
              </span>
            )}
          </Link>
        </div>

        {/* CENTER: search bar — desktop only */}
        {showSearch && (
          <form
            onSubmit={handleSearch}
            className="flex flex-1 mx-4"
            role="search"
          >
            <div className="relative w-full">
              <input
                ref={searchRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Products"
                className="w-full pl-4 pr-11 py-2.5 text-sm rounded-md border outline-none transition-[border-color,box-shadow]"
                style={{
                  borderColor: 'var(--color-border, #e5e5e5)',
                  color: 'var(--color-text)',
                  backgroundColor: 'var(--color-surface, #f9fafb)',
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-primary)';
                  e.currentTarget.style.boxShadow =
                    '0 0 0 3px color-mix(in srgb, var(--color-primary) 15%, transparent)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-border, #e5e5e5)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              />
              <button
                type="submit"
                className="absolute right-0 top-0 h-full px-3 flex items-center justify-center transition-opacity hover:opacity-70"
                aria-label="Search"
                style={{ color: 'var(--color-muted)' }}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="w-4 h-4"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
              </button>
            </div>
          </form>
        )}

        {/* RIGHT: account + cart */}
        <div className="flex items-center gap-0.5 shrink-0">
          {/* Account — desktop only */}
          <Link
            href={
              isLoggedIn
                ? `/${storeHandle}/account`
                : `/${storeHandle}/account/login`
            }
            className="hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:rounded-md"
            style={{ color: 'var(--color-text)' }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="w-4 h-4 shrink-0"
              aria-hidden="true"
            >
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>{isLoggedIn ? 'Account' : 'Login / Register'}</span>
          </Link>

          {/* Cart — always visible */}
          <Link
            href={`/${storeHandle}/cart`}
            className="relative flex items-center justify-center w-10 h-10 rounded-md transition-colors hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}
            style={{ color: 'var(--color-text)' }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="w-5 h-5"
              aria-hidden="true"
            >
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 01-8 0" />
            </svg>

            {mounted && count > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full px-1 text-[10px] font-semibold text-white tabular-nums leading-none"
                style={{ backgroundColor: 'var(--color-primary)' }}
                aria-hidden="true"
              >
                {count > 99 ? '99+' : count}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
