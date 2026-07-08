'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams, usePathname } from 'next/navigation';
import Link from 'next/link';

// Auth pages share this layout tree but must not trigger the protected redirect.
const AUTH_SUFFIXES = [
  '/account/login',
  '/account/register',
  '/account/forgot-password',
  '/account/reset-password',
];

function isAuthPath(pathname: string): boolean {
  return AUTH_SUFFIXES.some((suffix) => pathname.endsWith(suffix));
}

interface NavLinkProps {
  href: string;
  children: React.ReactNode;
  pathname: string;
}

function NavLink({ href, children, pathname }: NavLinkProps) {
  const active = pathname === href || pathname.startsWith(href + '/');
  return (
    <Link
      href={href}
      className="block rounded-md px-3 py-2 text-sm font-medium transition-opacity hover:opacity-70"
      style={{
        color: active ? 'var(--color-accent)' : 'var(--color-text)',
        backgroundColor: active ? 'color-mix(in srgb, var(--color-accent) 10%, transparent)' : 'transparent',
      }}
    >
      {children}
    </Link>
  );
}

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ storeHandle: string }>();
  const storeHandle = params.storeHandle;
  const router = useRouter();
  const pathname = usePathname();

  const [customerName, setCustomerName] = useState<string>('');
  const [customerEmail, setCustomerEmail] = useState<string>('');
  const [ready, setReady] = useState(false);

  const onAuth = isAuthPath(pathname);

  useEffect(() => {
    if (onAuth) {
      setReady(true);
      return;
    }
    const token = localStorage.getItem(`customer_access_token_${storeHandle}`);
    if (!token) {
      router.replace(`/${storeHandle}/account/login`);
      return;
    }
    // Try to read cached customer info from localStorage (set at login/register)
    const cached = localStorage.getItem(`customer_info_${storeHandle}`);
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as { email?: string; first_name?: string; last_name?: string };
        const name = [parsed.first_name, parsed.last_name].filter(Boolean).join(' ');
        setCustomerName(name);
        setCustomerEmail(parsed.email ?? '');
      } catch {
        // ignore parse errors
      }
    }
    setReady(true);
  }, [storeHandle, router, onAuth]);

  // Auth pages: just render children, no sidebar, no redirect
  if (onAuth) {
    return <>{children}</>;
  }

  // Protected pages: wait for token check
  if (!ready) {
    return (
      <div className="py-20 flex items-center justify-center">
        <svg className="h-6 w-6 animate-spin" style={{ color: 'var(--color-muted)' }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    );
  }

  function handleSignOut() {
    localStorage.removeItem(`customer_access_token_${storeHandle}`);
    localStorage.removeItem(`customer_info_${storeHandle}`);
    router.replace(`/${storeHandle}/account/login`);
  }

  return (
    <div className="py-10">
      <div className="flex flex-col gap-8 lg:flex-row">
        {/* ─── Sidebar ─── */}
        <aside className="lg:w-56 shrink-0">
          <div
            className="rounded-lg border p-5 mb-4"
            style={{ borderColor: 'var(--color-muted)' }}
          >
            <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text)' }}>
              {customerName || 'My Account'}
            </p>
            {customerEmail && (
              <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--color-muted)' }}>
                {customerEmail}
              </p>
            )}
          </div>

          <nav className="space-y-1">
            <NavLink href={`/${storeHandle}/account/orders`} pathname={pathname}>
              Orders
            </NavLink>
            <NavLink href={`/${storeHandle}/account/profile`} pathname={pathname}>
              Profile
            </NavLink>
            <NavLink href={`/${storeHandle}/account/addresses`} pathname={pathname}>
              Addresses
            </NavLink>
            <button
              onClick={handleSignOut}
              className="block w-full text-left rounded-md px-3 py-2 text-sm font-medium transition-opacity hover:opacity-70"
              style={{ color: 'var(--color-muted)' }}
            >
              Sign out
            </button>
          </nav>
        </aside>

        {/* ─── Content ─── */}
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
