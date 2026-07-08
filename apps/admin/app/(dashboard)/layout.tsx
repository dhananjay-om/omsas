'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

import { clearTokens, readAccessToken, browserSdk } from '@/lib/sdk';

import { Sidebar } from './_components/sidebar';
import { Topbar } from './_components/topbar';

interface MeUser {
  id: string;
  email: string;
  full_name: string;
  mfa_enabled: boolean;
}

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

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-400">Loading…</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar
          email={user.email}
          fullName={user.full_name}
          mfaEnabled={user.mfa_enabled}
          onSignOut={signOut}
        />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
