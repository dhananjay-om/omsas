'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { WebhookEndpoint } from '@omsaas/shared-types';

const AVAILABLE_EVENTS = [
  'order.created',
  'order.paid',
  'order.fulfilled',
  'order.cancelled',
  'product.created',
  'product.updated',
  'customer.created',
] as const;

export default function WebhooksPage() {
  const { id: storeId } = useParams<{ id: string }>();

  const [webhooks, setWebhooks] = useState<WebhookEndpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Create form state
  const [showForm, setShowForm] = useState(false);
  const [formUrl, setFormUrl] = useState('');
  const [formEvents, setFormEvents] = useState<string[]>([]);
  const [formSecret, setFormSecret] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;
    browserSdk(token)
      .listWebhooks(storeId)
      .then((result) => setWebhooks(result))
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load webhooks');
      })
      .finally(() => setLoading(false));
  }, [storeId]);

  function toggleEvent(event: string) {
    setFormEvents((prev) =>
      prev.includes(event) ? prev.filter((e) => e !== event) : [...prev, event],
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!formUrl || formEvents.length === 0) {
      setFormError('URL and at least one event are required.');
      return;
    }
    const token = readAccessToken();
    if (!token) return;
    setFormSubmitting(true);
    setFormError(null);
    try {
      const created = await browserSdk(token).createWebhook(storeId, {
        url: formUrl,
        events: formEvents,
        secret: formSecret || undefined,
      });
      setWebhooks((prev) => [created, ...prev]);
      setFormUrl('');
      setFormEvents([]);
      setFormSecret('');
      setShowForm(false);
    } catch (err: unknown) {
      const apiErr = err as { errors?: Array<{ message: string }> };
      setFormError(apiErr.errors?.[0]?.message ?? 'Failed to create webhook');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleToggle(webhook: WebhookEndpoint) {
    const token = readAccessToken();
    if (!token) return;
    setActionError(null);
    try {
      const updated = await browserSdk(token).updateWebhook(storeId, webhook.id, {
        is_active: !webhook.is_active,
      });
      setWebhooks((prev) => prev.map((w) => (w.id === webhook.id ? updated : w)));
    } catch (err: unknown) {
      const apiErr = err as { errors?: Array<{ message: string }> };
      setActionError(apiErr.errors?.[0]?.message ?? 'Failed to update webhook');
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Delete this webhook? This cannot be undone.')) return;
    const token = readAccessToken();
    if (!token) return;
    setActionError(null);
    try {
      await browserSdk(token).deleteWebhook(storeId, id);
      setWebhooks((prev) => prev.filter((w) => w.id !== id));
    } catch (err: unknown) {
      const apiErr = err as { errors?: Array<{ message: string }> };
      setActionError(apiErr.errors?.[0]?.message ?? 'Failed to delete webhook');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Webhooks</h1>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {showForm ? 'Cancel' : 'Create Webhook'}
        </button>
      </div>

      {showForm ? (
        <form
          onSubmit={handleCreate}
          className="rounded-lg border bg-card p-4 space-y-4"
        >
          <h2 className="text-sm font-semibold">New Webhook</h2>

          {formError ? <Alert variant="destructive">{formError}</Alert> : null}

          <div className="space-y-1">
            <label htmlFor="webhook-url" className="text-sm font-medium">
              URL
            </label>
            <input
              id="webhook-url"
              type="url"
              required
              placeholder="https://example.com/webhook"
              value={formUrl}
              onChange={(e) => setFormUrl(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Events</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {AVAILABLE_EVENTS.map((event) => (
                <label key={event} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={formEvents.includes(event)}
                    onChange={() => toggleEvent(event)}
                    className="rounded border-input"
                  />
                  {event}
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="webhook-secret" className="text-sm font-medium">
              Secret <span className="text-muted-foreground">(optional)</span>
            </label>
            <input
              id="webhook-secret"
              type="text"
              placeholder="Leave blank to auto-generate"
              value={formSecret}
              onChange={(e) => setFormSecret(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={formSubmitting}
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {formSubmitting ? 'Creating…' : 'Create Webhook'}
            </button>
          </div>
        </form>
      ) : null}

      {error ? <Alert variant="destructive">{error}</Alert> : null}
      {actionError ? <Alert variant="destructive">{actionError}</Alert> : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : webhooks.length === 0 ? (
        <div className="rounded-lg border bg-card p-10 text-center">
          <p className="text-muted-foreground">No webhooks configured.</p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Create First Webhook
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th className="px-4 py-3 font-medium">URL</th>
                <th className="px-4 py-3 font-medium">Events</th>
                <th className="px-4 py-3 font-medium">Active</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {webhooks.map((webhook) => (
                <tr key={webhook.id} className="border-b last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground max-w-[220px] truncate">
                    {webhook.url.length > 50 ? webhook.url.slice(0, 50) + '…' : webhook.url}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {webhook.events.map((event) => (
                        <span
                          key={event}
                          className="inline-block rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700"
                        >
                          {event}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        webhook.is_active
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {webhook.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(webhook.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggle(webhook)}
                        className="inline-flex h-9 items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors hover:bg-muted"
                      >
                        {webhook.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <Link
                        href={`/stores/${storeId}/webhooks/${webhook.id}`}
                        className="inline-flex h-9 items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors hover:bg-muted"
                      >
                        Deliveries
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(webhook.id)}
                        className="inline-flex h-9 items-center justify-center rounded-md bg-destructive px-3 text-sm font-medium text-destructive-foreground transition-colors hover:bg-destructive/90"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
