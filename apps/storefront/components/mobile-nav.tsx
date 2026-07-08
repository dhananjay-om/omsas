'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';

interface NavItem {
  id: string;
  title: string;
  link_type: string;
  link_value: string | null;
}

interface Props {
  storeHandle: string;
  logoUrl?: string | null;
  navItems?: NavItem[];
}

export function MobileNav({ storeHandle, logoUrl, navItems }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Detect reduced-motion preference
  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mql.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  // Listen for the custom DOM event emitted by the hamburger button
  useEffect(() => {
    window.addEventListener('open-mobile-nav', open);
    return () => window.removeEventListener('open-mobile-nav', open);
  }, [open]);

  // Lock body scroll while drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, close]);

  const navLinks: Array<{ label: string; href: string }> = navItems && navItems.length > 0
    ? navItems.map((item) => {
        let href = `/${storeHandle}`;
        if (item.link_type === 'url' && item.link_value) {
          href = item.link_value;
        } else if (item.link_type === 'collection' && item.link_value) {
          href = `/${storeHandle}/collections/${item.link_value}`;
        } else if (item.link_type === 'product' && item.link_value) {
          href = `/${storeHandle}/products/${item.link_value}`;
        } else if (item.link_type === 'page' && item.link_value) {
          href = `/${storeHandle}/pages/${item.link_value}`;
        }
        return { label: item.title, href };
      })
    : [
        { label: 'Products', href: `/${storeHandle}/products` },
        { label: 'Collections', href: `/${storeHandle}/collections` },
        { label: 'Blog', href: `/${storeHandle}/blogs` },
        { label: 'Account', href: `/${storeHandle}/account` },
      ];

  const transitionStyle = prefersReducedMotion ? {} : { transition: 'transform 300ms ease' };
  const backdropTransition = prefersReducedMotion ? {} : { transition: 'opacity 300ms ease' };

  return (
    <>
      {/* Backdrop */}
      <div
        suppressHydrationWarning
        className="fixed inset-0 bg-black/40 z-40"
        style={{
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? 'auto' : 'none',
          ...backdropTransition,
        }}
        onClick={close}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div
        suppressHydrationWarning
        className="fixed left-0 top-0 h-full w-[300px] z-50 flex flex-col shadow-xl border-r"
        style={{
          backgroundColor: 'var(--color-background, #ffffff)',
          borderColor: 'var(--color-border, #e5e7eb)',
          transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
          ...transitionStyle,
        }}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
      >
        {/* Drawer header: close + logo */}
        <div className="flex items-center justify-between px-4 h-16 shrink-0">
          <button
            type="button"
            onClick={close}
            className="flex items-center justify-center w-9 h-9 rounded-md transition-colors hover:bg-black/5"
            style={{ color: 'var(--color-muted)' }}
            aria-label="Close navigation menu"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-5 h-5" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          <Link href={`/${storeHandle}`} onClick={close} aria-label="Go to homepage">
            {logoUrl ? (
              <img src={logoUrl} alt="Store logo" className="h-8 w-auto object-contain max-w-[140px]" />
            ) : (
              <span className="text-base font-bold tracking-tight" style={{ color: 'var(--color-primary)' }}>
                Store
              </span>
            )}
          </Link>
        </div>

        {/* Auth buttons */}
        <div className="px-4 pb-4 space-y-2 shrink-0">
          <Link
            href={`/${storeHandle}/account/register`}
            onClick={close}
            className="flex items-center justify-center w-full py-2.5 px-4 rounded-md text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 transition-colors"
          >
            Sign Up
          </Link>
          <Link
            href={`/${storeHandle}/account/login`}
            onClick={close}
            className="flex items-center gap-2 px-1 py-1.5 text-sm font-medium transition-colors hover:opacity-70"
            style={{ color: 'var(--color-text)' }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4 shrink-0" aria-hidden="true">
              <path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4" />
              <polyline points="10 17 15 12 10 7" />
              <line x1="15" y1="12" x2="3" y2="12" />
            </svg>
            Log in
          </Link>
        </div>

        {/* Divider + Main Menu */}
        <div className="shrink-0 px-4 pb-3 border-t" style={{ borderColor: 'var(--color-border, #e5e5e5)' }}>
          <p className="pt-4 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-muted)' }}>
            Main Menu
          </p>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto" aria-label="Main navigation">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={close}
              className="flex items-center justify-between px-4 py-3 text-sm font-medium border-b transition-colors hover:bg-black/5"
              style={{
                color: 'var(--color-text)',
                borderColor: 'var(--color-border, #e5e5e5)',
              }}
            >
              <span>{link.label}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4 shrink-0 opacity-40" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
