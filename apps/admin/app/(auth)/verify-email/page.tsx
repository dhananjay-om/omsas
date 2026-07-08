'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { browserSdk } from '@/lib/sdk';

type Status = 'pending' | 'ok' | 'error';

function VerifyEmailForm() {
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const [status, setStatus] = useState<Status>('pending');
  const [message, setMessage] = useState<string>('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Missing token');
      return;
    }
    browserSdk()
      .verifyEmail({ token })
      .then(() => setStatus('ok'))
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setStatus('error');
        setMessage(err.errors?.[0]?.message ?? 'Verification failed');
      });
  }, [token]);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Email verification</h1>
      {status === 'pending' && <Alert>Verifying your email…</Alert>}
      {status === 'ok' && <Alert>Email verified. You can now sign in.</Alert>}
      {status === 'error' && <Alert variant="destructive">{message}</Alert>}
      <Link href="/login" className="text-sm text-orange-600 hover:underline">Back to sign in</Link>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen">
      <div className="hidden w-[420px] shrink-0 flex-col justify-between bg-gradient-to-b from-orange-600 to-orange-800 p-10 lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-sm font-black text-white">O</div>
          <span className="text-base font-bold text-white">OMS SaaS</span>
        </div>
        <div>
          <p className="text-3xl font-bold leading-snug text-white">Almost<br />there.</p>
          <p className="mt-3 text-sm text-orange-200">Confirming your email address.</p>
        </div>
        <p className="text-xs text-orange-300">© 2026 OrangeMantra Technologies</p>
      </div>
      <div className="flex flex-1 items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-600 text-xs font-black text-white">O</div>
            <span className="font-bold text-gray-900">OMS SaaS</span>
          </div>
          <Suspense fallback={<p className="text-sm text-gray-400">Loading…</p>}>
            <VerifyEmailForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
