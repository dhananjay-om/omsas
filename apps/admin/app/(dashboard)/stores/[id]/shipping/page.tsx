'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { ShippingZone } from '@omsaas/shared-types';

export default function ShippingPage() {
  const { id: storeId } = useParams<{ id: string }>();

  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Create form state
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState('');
  const [formCountries, setFormCountries] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;
    browserSdk(token)
      .listShippingZones(storeId)
      .then((result) => setZones(result))
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load shipping zones');
      })
      .finally(() => setLoading(false));
  }, [storeId]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!formName || !formCountries) {
      setFormError('Name and countries are required.');
      return;
    }
    const countries = formCountries
      .split(',')
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean);
    if (countries.length === 0) {
      setFormError('Enter at least one country code.');
      return;
    }
    const token = readAccessToken();
    if (!token) return;
    setFormSubmitting(true);
    setFormError(null);
    try {
      const created = await browserSdk(token).createShippingZone(storeId, {
        name: formName,
        countries,
        is_active: formIsActive,
      });
      setZones((prev) => [...prev, created]);
      setFormName('');
      setFormCountries('');
      setFormIsActive(true);
      setShowForm(false);
    } catch (err: unknown) {
      const apiErr = err as { errors?: Array<{ message: string }> };
      setFormError(apiErr.errors?.[0]?.message ?? 'Failed to create shipping zone');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Delete this shipping zone? This cannot be undone.')) return;
    const token = readAccessToken();
    if (!token) return;
    setActionError(null);
    try {
      await browserSdk(token).deleteShippingZone(storeId, id);
      setZones((prev) => prev.filter((z) => z.id !== id));
    } catch (err: unknown) {
      const apiErr = err as { errors?: Array<{ message: string }> };
      setActionError(apiErr.errors?.[0]?.message ?? 'Failed to delete shipping zone');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Shipping Zones</h1>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {showForm ? 'Cancel' : 'Add Zone'}
        </button>
      </div>

      {showForm ? (
        <form onSubmit={handleCreate} className="rounded-lg border bg-card p-4 space-y-4">
          <h2 className="text-sm font-semibold">New Shipping Zone</h2>

          {formError ? <Alert variant="destructive">{formError}</Alert> : null}

          <div className="space-y-1">
            <label htmlFor="zone-name" className="text-sm font-medium">
              Zone Name
            </label>
            <input
              id="zone-name"
              type="text"
              required
              placeholder="e.g. Domestic, Europe, Worldwide"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="zone-countries" className="text-sm font-medium">
              Countries{' '}
              <span className="text-muted-foreground">(comma-separated ISO codes, e.g. IN,US,GB)</span>
            </label>
            <input
              id="zone-countries"
              type="text"
              required
              placeholder="IN,US,GB"
              value={formCountries}
              onChange={(e) => setFormCountries(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              id="zone-active"
              type="checkbox"
              checked={formIsActive}
              onChange={(e) => setFormIsActive(e.target.checked)}
              className="rounded border-input"
            />
            <label htmlFor="zone-active" className="text-sm font-medium">
              Active
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={formSubmitting}
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {formSubmitting ? 'Creating…' : 'Create Zone'}
            </button>
          </div>
        </form>
      ) : null}

      {error ? <Alert variant="destructive">{error}</Alert> : null}
      {actionError ? <Alert variant="destructive">{actionError}</Alert> : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : zones.length === 0 ? (
        <div className="rounded-lg border bg-card p-10 text-center">
          <p className="text-muted-foreground">No shipping zones configured.</p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Add First Zone
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {zones.map((zone) => (
            <div key={zone.id} className="rounded-lg border bg-card">
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-4">
                  <div>
                    <p className="font-medium text-sm">{zone.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {zone.countries.join(', ') || '—'}
                    </p>
                  </div>
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                      zone.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {zone.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedId((prev) => (prev === zone.id ? null : zone.id))}
                    className="inline-flex h-9 items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors hover:bg-muted"
                  >
                    {expandedId === zone.id ? 'Hide Rates' : 'View Rates'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(zone.id)}
                    className="inline-flex h-9 items-center justify-center rounded-md bg-destructive px-3 text-sm font-medium text-destructive-foreground transition-colors hover:bg-destructive/90"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {expandedId === zone.id ? (
                <div className="border-t px-4 py-3">
                  {zone.rates && zone.rates.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b bg-muted/40 text-left">
                            <th className="px-3 py-2 font-medium">Rate Name</th>
                            <th className="px-3 py-2 font-medium">Carrier</th>
                            <th className="px-3 py-2 font-medium">Price</th>
                            <th className="px-3 py-2 font-medium">Est. Days</th>
                            <th className="px-3 py-2 font-medium">Active</th>
                          </tr>
                        </thead>
                        <tbody>
                          {zone.rates.map((rate) => (
                            <tr key={rate.id} className="border-b last:border-0">
                              <td className="px-3 py-2">{rate.name}</td>
                              <td className="px-3 py-2 text-muted-foreground">{rate.carrier || '—'}</td>
                              <td className="px-3 py-2">{parseFloat(rate.price).toFixed(2)}</td>
                              <td className="px-3 py-2 text-muted-foreground">
                                {rate.estimated_days ?? '—'}
                              </td>
                              <td className="px-3 py-2">
                                <span
                                  className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                                    rate.is_active
                                      ? 'bg-green-100 text-green-700'
                                      : 'bg-gray-100 text-gray-700'
                                  }`}
                                >
                                  {rate.is_active ? 'Active' : 'Inactive'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No rates configured for this zone.</p>
                  )}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
