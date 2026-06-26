'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { browserSdk, clearTokens, readAccessToken } from '@/lib/sdk';
import { StoreSwitcher } from './_components/store-switcher';

interface MeUser { id: string; email: string; full_name: string; mfa_enabled: boolean }

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<MeUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    browserSdk(token)
      .me()
      .then((u) => setUser(u))
      .catch(() => {
        clearTokens();
        router.push('/login');
      })
      .finally(() => setLoading(false));
  }, [router]);

  function signOut() {
    clearTokens();
    router.push('/login');
  }

  if (loading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  if (!user) return null;

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b px-6 py-3">
        <div className="flex items-center gap-4">
          <span className="text-lg font-semibold">OMS SaaS</span>
          <StoreSwitcher />
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">{user.email}</span>
          {!user.mfa_enabled ? (
            <a href="/settings/mfa" className="rounded bg-amber-100 px-2 py-1 text-xs text-amber-900">
              Enable 2FA
            </a>
          ) : null}
          <Button variant="outline" size="sm" onClick={signOut}>Sign out</Button>
        </div>
      </header>
      <main className="container mx-auto px-6 py-6">{children}</main>
    </div>
  );
}
