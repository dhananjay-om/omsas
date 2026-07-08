'use client';

import Link from 'next/link';
import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk } from '@/lib/sdk';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await browserSdk().forgotPassword({ email });
    } finally {
      setSent(true);
      setLoading(false);
    }
  }

  const shell = (content: React.ReactNode) => (
    <div className="flex min-h-screen">
      <div className="hidden w-[420px] shrink-0 flex-col justify-between bg-gradient-to-b from-orange-600 to-orange-800 p-10 lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-sm font-black text-white">O</div>
          <span className="text-base font-bold text-white">OMS SaaS</span>
        </div>
        <div>
          <p className="text-3xl font-bold leading-snug text-white">Account<br />recovery.</p>
          <p className="mt-3 text-sm text-orange-200">We&apos;ll get you back in seconds.</p>
        </div>
        <p className="text-xs text-orange-300">© 2026 OrangeMantra Technologies</p>
      </div>
      <div className="flex flex-1 items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-600 text-xs font-black text-white">O</div>
            <span className="font-bold text-gray-900">OMS SaaS</span>
          </div>
          {content}
        </div>
      </div>
    </div>
  );

  if (sent) {
    return shell(
      <div className="space-y-5">
        <h1 className="text-2xl font-bold text-gray-900">Check your inbox</h1>
        <Alert>If an account exists for {email}, a reset link has been emailed.</Alert>
        <Link href="/login" className="text-sm text-orange-600 hover:underline">Back to sign in</Link>
      </div>
    );
  }

  return shell(
    <form onSubmit={onSubmit} className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Reset your password</h1>
      <p className="text-sm text-gray-500">Enter your email and we&apos;ll send a reset link.</p>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700" disabled={loading}>
        {loading ? 'Sending…' : 'Send reset link'}
      </Button>
      <Link href="/login" className="block text-center text-sm text-orange-600 hover:underline">Back to sign in</Link>
    </form>
  );
}
