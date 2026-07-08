'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { storefrontApi } from '@/lib/api';

export default function ForgotPasswordPage() {
  const params = useParams<{ storeHandle: string }>();
  const storeHandle = params.storeHandle;

  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await storefrontApi.forgotPassword(storeHandle, trimmed);
    } catch {
      // Always show the success state — don't reveal if an email exists
    } finally {
      setLoading(false);
      setSubmitted(true);
    }
  }

  return (
    <div className="py-16 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold font-heading mb-1" style={{ color: 'var(--color-text)' }}>
          Forgot password?
        </h1>
        <p className="text-sm mb-8" style={{ color: 'var(--color-muted)' }}>
          Enter your email and we&apos;ll send you a reset link.
        </p>

        {submitted ? (
          <div
            className="rounded-lg border p-6 text-center"
            style={{ borderColor: 'var(--color-muted)' }}
          >
            <div className="text-4xl mb-3">✉️</div>
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
              Check your inbox
            </p>
            <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
              If an account exists for <strong>{email}</strong>, we&apos;ve sent a
              password reset link.
            </p>
            <Link
              href={`/${storeHandle}/account/login`}
              className="mt-6 inline-block text-sm font-medium hover:opacity-70"
              style={{ color: 'var(--color-accent)' }}
            >
              ← Back to sign in
            </Link>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="rounded-lg border p-6 space-y-5"
            style={{ borderColor: 'var(--color-muted)' }}
            noValidate
          >
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
                Email
                <span className="ml-0.5" style={{ color: 'var(--color-accent)' }}>*</span>
              </label>
              <input
                type="email"
                value={email}
                autoComplete="email"
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 rounded-md border px-3 text-sm outline-none focus:ring-2 focus:ring-offset-1"
                style={{
                  borderColor: error ? '#ef4444' : 'var(--color-muted)',
                  color: 'var(--color-text)',
                  backgroundColor: 'transparent',
                }}
              />
              {error !== null && <p className="mt-1 text-xs text-red-500">{error}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-md text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{ backgroundColor: 'var(--color-accent)' }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Sending…
                </span>
              ) : (
                'Send reset link →'
              )}
            </button>

            <div className="text-center">
              <Link
                href={`/${storeHandle}/account/login`}
                className="text-sm hover:opacity-70"
                style={{ color: 'var(--color-muted)' }}
              >
                ← Back to sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
