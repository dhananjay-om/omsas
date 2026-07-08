'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, persistTokens } from '@/lib/sdk';

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '', full_name: '', organization_name: '' });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await browserSdk().signup(form);
      persistTokens(res.tokens);
      router.push('/dashboard?welcome=1');
    } catch (err) {
      const e = err as { errors?: Array<{ code: string; message: string }> };
      setError(e.errors?.[0]?.message ?? 'Signup failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Left panel — brand */}
      <div className="hidden w-[420px] shrink-0 flex-col justify-between bg-gradient-to-b from-orange-600 to-orange-800 p-10 lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-sm font-black text-white">
            O
          </div>
          <span className="text-base font-bold text-white">OMS SaaS</span>
        </div>
        <div>
          <p className="text-3xl font-bold leading-snug text-white">
            Start selling<br />in minutes.
          </p>
          <p className="mt-3 text-sm text-orange-200">
            7-day free trial. No credit card required.
          </p>
        </div>
        <p className="text-xs text-orange-300">© 2026 OrangeMantra Technologies</p>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-1 items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-600 text-xs font-black text-white">O</div>
            <span className="font-bold text-gray-900">OMS SaaS</span>
          </div>

          <h1 className="text-2xl font-bold text-gray-900">Create your account</h1>
          <p className="mt-1 text-sm text-gray-500">7-day free trial — no card needed.</p>

          <form onSubmit={onSubmit} className="mt-8 space-y-5">
            {error ? <Alert variant="destructive">{error}</Alert> : null}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="full_name">Your name</Label>
                <Input id="full_name" required value={form.full_name} onChange={(e) => update('full_name', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="organization_name">Company</Label>
                <Input
                  id="organization_name"
                  required
                  value={form.organization_name}
                  onChange={(e) => update('organization_name', e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Work email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password <span className="text-gray-400 font-normal">(min 10 chars)</span></Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700" disabled={loading}>
              {loading ? 'Creating account…' : 'Create account — free for 7 days'}
            </Button>
            <p className="text-center text-sm text-gray-500">
              Already have an account?{' '}
              <Link href="/login" className="text-orange-600 hover:underline">Sign in</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
