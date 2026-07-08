'use client';

import { useState, Suspense } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { storefrontApi } from '@/lib/api';

function ResetPasswordForm() {
  const params = useParams<{ storeHandle: string }>();
  const storeHandle = params.storeHandle;
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!token) {
      setServerError('Invalid or missing reset token. Please request a new reset link.');
      return;
    }

    const errs: Record<string, string> = {};
    if (!newPassword) errs.newPassword = 'New password is required';
    if (newPassword.length > 0 && newPassword.length < 8) errs.newPassword = 'Password must be at least 8 characters';
    if (newPassword !== confirmPassword) errs.confirmPassword = 'Passwords do not match';

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setServerError(null);
    setLoading(true);

    try {
      await storefrontApi.resetPassword(storeHandle, { token, new_password: newPassword });
      router.replace(`/${storeHandle}/account/login?reset=success`);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Password reset failed. The link may have expired.',
      );
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div
        className="rounded-lg border p-6 text-center"
        style={{ borderColor: 'var(--color-muted)' }}
      >
        <p className="text-sm mb-4" style={{ color: 'var(--color-text)' }}>
          Invalid or missing reset token.
        </p>
        <Link
          href={`/${storeHandle}/account/forgot-password`}
          className="text-sm font-medium hover:opacity-70"
          style={{ color: 'var(--color-accent)' }}
        >
          Request a new link →
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="rounded-lg border p-6 space-y-5"
      style={{ borderColor: 'var(--color-muted)' }}
      noValidate
    >
      <div>
        <label className="block text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
          New password
          <span className="ml-0.5" style={{ color: 'var(--color-accent)' }}>*</span>
        </label>
        <input
          type="password"
          value={newPassword}
          autoComplete="new-password"
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full h-10 rounded-md border px-3 text-sm outline-none focus:ring-2 focus:ring-offset-1"
          style={{
            borderColor: errors.newPassword ? '#ef4444' : 'var(--color-muted)',
            color: 'var(--color-text)',
            backgroundColor: 'transparent',
          }}
        />
        {errors.newPassword && <p className="mt-1 text-xs text-red-500">{errors.newPassword}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
          Confirm new password
          <span className="ml-0.5" style={{ color: 'var(--color-accent)' }}>*</span>
        </label>
        <input
          type="password"
          value={confirmPassword}
          autoComplete="new-password"
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full h-10 rounded-md border px-3 text-sm outline-none focus:ring-2 focus:ring-offset-1"
          style={{
            borderColor: errors.confirmPassword ? '#ef4444' : 'var(--color-muted)',
            color: 'var(--color-text)',
            backgroundColor: 'transparent',
          }}
        />
        {errors.confirmPassword && (
          <p className="mt-1 text-xs text-red-500">{errors.confirmPassword}</p>
        )}
      </div>

      {serverError !== null && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {serverError}
        </div>
      )}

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
            Resetting…
          </span>
        ) : (
          'Reset password →'
        )}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  const params = useParams<{ storeHandle: string }>();
  const storeHandle = params.storeHandle;

  return (
    <div className="py-16 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold font-heading mb-1" style={{ color: 'var(--color-text)' }}>
          Set new password
        </h1>
        <p className="text-sm mb-8" style={{ color: 'var(--color-muted)' }}>
          Choose a strong password you haven&apos;t used before.
        </p>

        <Suspense
          fallback={
            <div className="flex justify-center py-8">
              <svg className="h-6 w-6 animate-spin" style={{ color: 'var(--color-muted)' }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          }
        >
          <ResetPasswordForm />
        </Suspense>

        <div className="mt-5 text-center">
          <Link
            href={`/${storeHandle}/account/login`}
            className="text-sm hover:opacity-70"
            style={{ color: 'var(--color-muted)' }}
          >
            ← Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
