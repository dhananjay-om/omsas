'use client';

import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { storefrontApi } from '@/lib/api';

function Field({
  label,
  type = 'text',
  value,
  onChange,
  error,
  required,
  autoComplete,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
        {label}
        {required && <span className="ml-0.5" style={{ color: 'var(--color-accent)' }}>*</span>}
      </label>
      <input
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-10 rounded-md border px-3 text-sm outline-none focus:ring-2 focus:ring-offset-1"
        style={{
          borderColor: error ? '#ef4444' : 'var(--color-muted)',
          color: 'var(--color-text)',
          backgroundColor: 'transparent',
        }}
      />
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

export default function RegisterPage() {
  const params = useParams<{ storeHandle: string }>();
  const storeHandle = params.storeHandle;
  const router = useRouter();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptsMarketing, setAcceptsMarketing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const errs: Record<string, string> = {};
    if (!email.trim() || !email.includes('@')) errs.email = 'Valid email is required';
    if (!password) errs.password = 'Password is required';
    if (password.length > 0 && password.length < 8) errs.password = 'Password must be at least 8 characters';
    if (password !== confirmPassword) errs.confirmPassword = 'Passwords do not match';

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setServerError(null);
    setLoading(true);

    try {
      const result = await storefrontApi.customerRegister(storeHandle, {
        email: email.trim(),
        password,
        ...(firstName.trim() ? { first_name: firstName.trim() } : {}),
        ...(lastName.trim() ? { last_name: lastName.trim() } : {}),
        accepts_marketing: acceptsMarketing,
      });
      localStorage.setItem(`customer_access_token_${storeHandle}`, result.access_token);
      localStorage.setItem(
        `customer_info_${storeHandle}`,
        JSON.stringify({
          email: result.customer.email,
          first_name: result.customer.first_name,
          last_name: result.customer.last_name,
        }),
      );
      router.replace(`/${storeHandle}/account/orders`);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="py-16 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold font-heading mb-1" style={{ color: 'var(--color-text)' }}>
          Create account
        </h1>
        <p className="text-sm mb-8" style={{ color: 'var(--color-muted)' }}>
          Join to track orders, save addresses, and more.
        </p>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-lg border p-6 space-y-5"
          style={{ borderColor: 'var(--color-muted)' }}
          noValidate
        >
          <div className="grid grid-cols-2 gap-4">
            <Field
              label="First name"
              value={firstName}
              onChange={setFirstName}
              autoComplete="given-name"
            />
            <Field
              label="Last name"
              value={lastName}
              onChange={setLastName}
              autoComplete="family-name"
            />
          </div>

          <Field
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            error={errors.email}
            required
            autoComplete="email"
          />
          <Field
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            error={errors.password}
            required
            autoComplete="new-password"
          />
          <Field
            label="Confirm password"
            type="password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            error={errors.confirmPassword}
            required
            autoComplete="new-password"
          />

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptsMarketing}
              onChange={(e) => setAcceptsMarketing(e.target.checked)}
              className="mt-0.5 shrink-0"
            />
            <span className="text-sm" style={{ color: 'var(--color-muted)' }}>
              Email me about new products and promotions
            </span>
          </label>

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
                Creating account…
              </span>
            ) : (
              'Create account →'
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-sm" style={{ color: 'var(--color-muted)' }}>
          Already have an account?{' '}
          <Link
            href={`/${storeHandle}/account/login`}
            className="font-medium hover:opacity-70"
            style={{ color: 'var(--color-accent)' }}
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
