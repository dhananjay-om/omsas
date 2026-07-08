'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { WebhookDelivery, WebhookEndpoint } from '@omsaas/shared-types';

const DELIVERY_STATUS_BADGE: Record<string, string> = {
  success: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  pending: 'bg-yellow-100 text-yellow-700',
};

export default function WebhookDetailPage() {
  const { id: storeId, webhookId } = useParams<{ id: string; webhookId: string }>();

  const [webhook, setWebhook] = useState<WebhookEndpoint | null>(null);
  const [deliveries, setDeliveries] = useState<WebhookDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [testStatus, setTestStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;
    const sdk = browserSdk(token);
    Promise.all([sdk.listWebhooks(storeId), sdk.listWebhookDeliveries(storeId, webhookId)])
      .then(([allWebhooks, dels]) => {
        const found = allWebhooks.find((w) => w.id === webhookId) ?? null;
        setWebhook(found);
        setDeliveries(dels);
      })
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load webhook details');
      })
      .finally(() => setLoading(false));
  }, [storeId, webhookId]);

  async function handleTest() {
    const token = readAccessToken();
    if (!token) return;
    setTesting(true);
    setTestStatus(null);
    try {
      const result = await browserSdk(token).testWebhook(storeId, webhookId);
      setTestStatus({ ok: true, message: result.message });
    } catch (err: unknown) {
      const apiErr = err as { errors?: Array<{ message: string }> };
      setTestStatus({
        ok: false,
        message: apiErr.errors?.[0]?.message ?? 'Test delivery failed',
      });
    } finally {
      setTesting(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  if (error) {
    return <Alert variant="destructive">{error}</Alert>;
  }

  if (!webhook) {
    return (
      <div className="rounded-lg border bg-card p-10 text-center">
        <p className="text-muted-foreground">Webhook not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Webhook Details</h1>
        <button
          type="button"
          onClick={handleTest}
          disabled={testing}
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          {testing ? 'Sending…' : 'Send Test Event'}
        </button>
      </div>

      {testStatus ? (
        <Alert variant={testStatus.ok ? 'default' : 'destructive'}>{testStatus.message}</Alert>
      ) : null}

      <div className="rounded-lg border bg-card p-4 space-y-3">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="font-medium text-muted-foreground">URL</p>
            <p className="break-all font-mono">{webhook.url}</p>
          </div>
          <div>
            <p className="font-medium text-muted-foreground">Status</p>
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                webhook.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
              }`}
            >
              {webhook.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div>
            <p className="font-medium text-muted-foreground">Events</p>
            <div className="flex flex-wrap gap-1 mt-1">
              {webhook.events.map((event) => (
                <span
                  key={event}
                  className="inline-block rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700"
                >
                  {event}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="font-medium text-muted-foreground">Created</p>
            <p>{new Date(webhook.created_at).toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Recent Deliveries</h2>

        {deliveries.length === 0 ? (
          <div className="rounded-lg border bg-card p-8 text-center">
            <p className="text-muted-foreground">No deliveries yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="px-4 py-3 font-medium">Event Type</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Attempts</th>
                  <th className="px-4 py-3 font-medium">Delivered At</th>
                  <th className="px-4 py-3 font-medium">Response Status</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map((delivery) => (
                  <tr key={delivery.id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-3 font-mono text-xs">{delivery.event_type}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                          DELIVERY_STATUS_BADGE[delivery.status] ?? 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {delivery.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{delivery.attempt_count}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {delivery.delivered_at
                        ? new Date(delivery.delivered_at).toLocaleString()
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {delivery.response_status ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
