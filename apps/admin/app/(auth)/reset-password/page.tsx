'use client';

import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { Suspense, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk } from '@/lib/sdk';

function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <div className="hidden w-[420px] shrink-0 flex-col justify-between bg-gradient-to-b from-orange-600 to-orange-800 p-10 lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-sm font-black text-white">O</div>
          <span className="text-base font-bold text-white">OMS SaaS</span>
        </div>
        <div>
          <p className="text-3xl font-bold leading-snug text-white">New password,<br />fresh start.</p>
          <p className="mt-3 text-sm text-orange-200">Choose something strong and memorable.</p>
        </div>
        <p className="text-xs text-orange-300">© 2026 OrangeMantra Technologies</p>
      </div>
      <div className="flex flex-1 items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-600 text-xs font-black text-white">O</div>
            <span className="font-bold text-gray-900">OMS SaaS</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await browserSdk().resetPassword({ token, password });
      router.push('/login?reset=1');
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setError(e.errors?.[0]?.message ?? 'Reset failed');
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="space-y-5">
        <Alert variant="destructive">Missing or invalid reset token.</Alert>
        <Link href="/forgot-password" className="text-sm text-orange-600 hover:underline">Request a new link</Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Choose a new password</h1>
      {error ? <Alert variant="destructive">{error}</Alert> : null}
      <div className="space-y-2">
        <Label htmlFor="password">New password <span className="text-gray-400 font-normal">(min 10 chars)</span></Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700" disabled={loading}>
        {loading ? 'Saving…' : 'Save new password'}
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <Suspense fallback={<p className="text-sm text-gray-400">Loading…</p>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
