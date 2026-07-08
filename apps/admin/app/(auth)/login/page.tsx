'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, persistTokens } from '@/lib/sdk';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await browserSdk().login({
        email,
        password,
        mfa_code: mfaCode || undefined,
      });
      if ('tokens' in res) {
        persistTokens(res.tokens);
        router.push('/dashboard');
      }
    } catch (err) {
      const e = err as { errors?: Array<{ code: string; message: string }> };
      const code = e.errors?.[0]?.code;
      if (code === 'MFA_REQUIRED') {
        setMfaRequired(true);
        setError('Enter your 6-digit authenticator code.');
      } else {
        setError(e.errors?.[0]?.message ?? 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Left panel — brand */}
      <div className="hidden w-[420px] shrink-0 flex-col justify-between bg-gradient-to-b from-orange-600 to-orange-800 p-10 lg:flex">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-sm font-black text-white">
              O
            </div>
            <span className="text-base font-bold text-white">OMS SaaS</span>
          </div>
        </div>
        <div>
          <p className="text-3xl font-bold leading-snug text-white">
            Your commerce,<br />your way.
          </p>
          <p className="mt-3 text-sm text-orange-200">
            Multi-store. Multi-tenant. Built for Indian merchants.
          </p>
        </div>
        <p className="text-xs text-orange-300">© 2026 OrangeMantra Technologies</p>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-1 items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md">
          {/* Mobile logo (shown only when left panel is hidden) */}
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-600 text-xs font-black text-white">O</div>
            <span className="font-bold text-gray-900">OMS SaaS</span>
          </div>

          <h1 className="text-2xl font-bold text-gray-900">Sign in</h1>
          <p className="mt-1 text-sm text-gray-500">Welcome back. Enter your credentials to continue.</p>

          <form onSubmit={onSubmit} className="mt-8 space-y-5">
            {error ? <Alert variant="destructive">{error}</Alert> : null}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {mfaRequired ? (
              <div className="space-y-2">
                <Label htmlFor="mfa">Authenticator code</Label>
                <Input
                  id="mfa"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                />
              </div>
            ) : null}
            <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
            <div className="flex justify-between text-sm text-muted-foreground">
              <Link href="/signup" className="hover:text-orange-600 hover:underline">Create account</Link>
              <Link href="/forgot-password" className="hover:text-orange-600 hover:underline">Forgot password?</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
