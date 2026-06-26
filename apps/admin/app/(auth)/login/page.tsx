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
    <form onSubmit={onSubmit} className="space-y-5">
      <h1 className="text-2xl font-semibold">Sign in</h1>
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
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? 'Signing in…' : 'Sign in'}
      </Button>
      <div className="flex justify-between text-sm text-muted-foreground">
        <Link href="/signup" className="hover:underline">Create account</Link>
        <Link href="/forgot-password" className="hover:underline">Forgot password?</Link>
      </div>
    </form>
  );
}
