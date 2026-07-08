'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { Store } from '@omsaas/shared-types';

const STATUS_BADGE: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700',
  active: 'bg-green-100 text-green-700',
  suspended: 'bg-yellow-100 text-yellow-800',
  archived: 'bg-red-100 text-red-700',
  deleted: 'bg-red-100 text-red-700',
};

export default function StoreSettingsPage() {
  const params = useParams<{ id: string }>();
  const storeId = params.id;

  const [store, setStore] = useState<Store | null>(null);
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('');
  const [timezone, setTimezone] = useState('');
  const [languages, setLanguages] = useState('');

  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;
    browserSdk(token)
      .getStore(storeId)
      .then((s) => {
        setStore(s);
        setName(s.name);
        setCurrency(s.currency);
        setTimezone(s.timezone);
        setLanguages(s.languages.join(', '));
      })
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setLoadError(err.errors?.[0]?.message ?? 'Failed to load store');
      })
      .finally(() => setLoading(false));
  }, [storeId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(false);
    setSaving(true);

    const token = readAccessToken();
    if (!token) return;

    const languagesArray = languages
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean);

    try {
      const updated = await browserSdk(token).updateStore(storeId, {
        name,
        currency,
        timezone,
        languages: languagesArray,
      });
      setStore(updated);
      setSaveSuccess(true);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setSaveError(e.errors?.[0]?.message ?? 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  if (loadError) {
    return <Alert variant="destructive">{loadError}</Alert>;
  }

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Store Settings</h1>
        {store ? (
          <p className="mt-1 text-sm text-muted-foreground">
            Manage settings for <span className="font-medium">{store.name}</span>
          </p>
        ) : null}
      </div>

      {store ? (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Status:</span>
          <span
            className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[store.status] ?? 'bg-gray-100 text-gray-700'}`}
          >
            {store.status}
          </span>
        </div>
      ) : null}

      {saveSuccess ? (
        <Alert>Settings saved successfully.</Alert>
      ) : null}
      {saveError ? <Alert variant="destructive">{saveError}</Alert> : null}

      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="name">Store name</Label>
          <Input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Input
            id="currency"
            type="text"
            required
            maxLength={3}
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
          />
          <p className="text-xs text-muted-foreground">3-letter ISO currency code (e.g. USD, EUR, GBP).</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="timezone">Timezone</Label>
          <Input
            id="timezone"
            type="text"
            required
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            IANA timezone string (e.g. UTC, America/New_York, Europe/London).
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="languages">Languages</Label>
          <Input
            id="languages"
            type="text"
            placeholder="en, fr, de"
            value={languages}
            onChange={(e) => setLanguages(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Comma-separated language codes (e.g. en, fr, de).
          </p>
        </div>

        <div className="pt-2">
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save Settings'}
          </Button>
        </div>
      </form>
    </div>
  );
}
