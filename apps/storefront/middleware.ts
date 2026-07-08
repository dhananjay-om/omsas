import { NextRequest, NextResponse } from 'next/server';

const MAIN_DOMAINS = new Set([
  'localhost',
  '127.0.0.1',
  // Add your primary storefront hostname(s) here
  ...(process.env.STOREFRONT_HOSTNAME ? [process.env.STOREFRONT_HOSTNAME] : []),
]);

const API_INTERNAL = process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';

// Simple in-process cache so we don't hit the API on every request.
// Edge runtime restarts clear it; that's fine — it's just a perf hint.
const domainCache = new Map<string, { handle: string; expiresAt: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

async function resolveCustomDomain(hostname: string): Promise<string | null> {
  const cached = domainCache.get(hostname);
  if (cached && cached.expiresAt > Date.now()) return cached.handle;

  try {
    const res = await fetch(
      `${API_INTERNAL}/api/storefront/v1/resolve-domain?domain=${encodeURIComponent(hostname)}`,
      { next: { revalidate: 300 } },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { data: string };
    const handle = json.data;
    domainCache.set(hostname, { handle, expiresAt: Date.now() + CACHE_TTL_MS });
    return handle;
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const hostname = req.headers.get('host')?.split(':')[0] ?? '';
  const pathname = req.nextUrl.pathname;

  // Skip for main domain(s) and Next.js internals.
  if (MAIN_DOMAINS.has(hostname) || pathname.startsWith('/_next') || pathname.startsWith('/favicon')) {
    return NextResponse.next();
  }

  // If already routed under a known store handle path, pass through.
  if (pathname.startsWith('/api')) return NextResponse.next();

  const storeHandle = await resolveCustomDomain(hostname);
  if (!storeHandle) return NextResponse.next();

  // Rewrite /path → /[storeHandle]/path without changing the browser URL.
  const rewrittenPath = `/${storeHandle}${pathname === '/' ? '' : pathname}`;
  const url = req.nextUrl.clone();
  url.pathname = rewrittenPath;

  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
