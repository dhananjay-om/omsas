'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { browserSdk } from '@/lib/sdk';

type Status = 'pending' | 'ok' | 'error';

export default function VerifyEmailPage() {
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
      <h1 className="text-2xl font-semibold">Email verification</h1>
      {status === 'pending' && <Alert>Verifying…</Alert>}
      {status === 'ok' && <Alert>Email verified. You can now sign in.</Alert>}
      {status === 'error' && <Alert variant="destructive">{message}</Alert>}
      <Link href="/login" className="text-sm hover:underline">Back to sign in</Link>
    </div>
  );
}
