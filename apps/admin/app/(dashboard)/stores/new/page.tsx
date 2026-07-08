'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';

export default function NewStorePage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [timezone, setTimezone] = useState('UTC');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  function deriveHandle(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
  }

  function handleNameChange(value: string) {
    setName(value);
    if (!handle) {
      setHandle(deriveHandle(value));
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);

    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      await browserSdk(token).createStore({ name, handle, currency, timezone, languages: [] });
      router.push('/stores');
    } catch (err) {
      const e = err as { errors?: Array<{ code: string; message: string; field?: string }> };
      const errors = e.errors ?? [];
      const fields: Record<string, string> = {};
      for (const error of errors) {
        if (error.field) {
          fields[error.field] = error.message;
        }
      }
      if (Object.keys(fields).length > 0) {
        setFieldErrors(fields);
      } else {
        setError(errors[0]?.message ?? 'Failed to create store');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Create Store</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Set up a new store for your tenant.
        </p>
      </div>

      {error ? <Alert variant="destructive">{error}</Alert> : null}

      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="name">Store name</Label>
          <Input
            id="name"
            type="text"
            required
            placeholder="My Awesome Store"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
          />
          {fieldErrors.name ? (
            <p className="text-xs text-destructive">{fieldErrors.name}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="handle">Handle (URL slug)</Label>
          <Input
            id="handle"
            type="text"
            required
            placeholder="my-awesome-store"
            pattern="[a-z0-9-]+"
            value={handle}
            onChange={(e) => setHandle(deriveHandle(e.target.value))}
          />
          <p className="text-xs text-muted-foreground">
            Lowercase letters, numbers, and hyphens only.
          </p>
          {fieldErrors.handle ? (
            <p className="text-xs text-destructive">{fieldErrors.handle}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Input
            id="currency"
            type="text"
            required
            placeholder="USD"
            maxLength={3}
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
          />
          <p className="text-xs text-muted-foreground">3-letter ISO currency code (e.g. USD, EUR, GBP).</p>
          {fieldErrors.currency ? (
            <p className="text-xs text-destructive">{fieldErrors.currency}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="timezone">Timezone</Label>
          <Input
            id="timezone"
            type="text"
            required
            placeholder="UTC"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            IANA timezone string (e.g. UTC, America/New_York, Europe/London).
          </p>
          {fieldErrors.timezone ? (
            <p className="text-xs text-destructive">{fieldErrors.timezone}</p>
          ) : null}
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={loading}>
            {loading ? 'Creating…' : 'Create Store'}
          </Button>
          <Link
            href="/stores"
            className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
