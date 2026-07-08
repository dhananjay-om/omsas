'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { EmailCampaign } from '@omsaas/shared-types';

const STATUS_BADGE: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700',
  scheduled: 'bg-blue-100 text-blue-700',
  sending: 'bg-yellow-100 text-yellow-700',
  sent: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function CampaignsPage() {
  const { id: storeId } = useParams<{ id: string }>();

  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;
    browserSdk(token)
      .listCampaigns(storeId)
      .then((result) => setCampaigns(result.data))
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load campaigns');
      })
      .finally(() => setLoading(false));
  }, [storeId]);

  async function handleSend(campaign: EmailCampaign) {
    if (
      !window.confirm(
        `Send campaign "${campaign.name}" now? This will immediately dispatch emails to all recipients.`,
      )
    )
      return;

    const token = readAccessToken();
    if (!token) return;
    setActionError(null);
    setActionSuccess(null);
    try {
      const updated = await browserSdk(token).sendCampaign(storeId, campaign.id);
      setCampaigns((prev) => prev.map((c) => (c.id === campaign.id ? updated : c)));
      setActionSuccess(`Campaign "${campaign.name}" is now sending.`);
    } catch (err: unknown) {
      const apiErr = err as { errors?: Array<{ message: string }> };
      setActionError(apiErr.errors?.[0]?.message ?? 'Failed to send campaign');
    }
  }

  async function handleDelete(campaign: EmailCampaign) {
    if (!window.confirm(`Delete campaign "${campaign.name}"? This cannot be undone.`)) return;
    const token = readAccessToken();
    if (!token) return;
    setActionError(null);
    setActionSuccess(null);
    try {
      await browserSdk(token).deleteCampaign(storeId, campaign.id);
      setCampaigns((prev) => prev.filter((c) => c.id !== campaign.id));
    } catch (err: unknown) {
      const apiErr = err as { errors?: Array<{ message: string }> };
      setActionError(apiErr.errors?.[0]?.message ?? 'Failed to delete campaign');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Email Campaigns</h1>
        <Link
          href={`/stores/${storeId}/campaigns/new`}
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          New Campaign
        </Link>
      </div>

      {error ? <Alert variant="destructive">{error}</Alert> : null}
      {actionError ? <Alert variant="destructive">{actionError}</Alert> : null}
      {actionSuccess ? <Alert variant="default">{actionSuccess}</Alert> : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : campaigns.length === 0 ? (
        <div className="rounded-lg border bg-card p-10 text-center">
          <p className="text-muted-foreground">No email campaigns yet.</p>
          <Link
            href={`/stores/${storeId}/campaigns/new`}
            className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Create First Campaign
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Subject</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Recipients</th>
                <th className="px-4 py-3 font-medium">Scheduled</th>
                <th className="px-4 py-3 font-medium">Sent At</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((campaign) => (
                <tr key={campaign.id} className="border-b last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{campaign.name}</td>
                  <td className="px-4 py-3 text-muted-foreground max-w-[200px] truncate">
                    {campaign.subject}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        STATUS_BADGE[campaign.status] ?? 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {campaign.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{campaign.sent_count}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {campaign.scheduled_at
                      ? new Date(campaign.scheduled_at).toLocaleString()
                      : '—'}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {campaign.sent_at ? new Date(campaign.sent_at).toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/stores/${storeId}/campaigns/${campaign.id}`}
                        className="inline-flex h-9 items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors hover:bg-muted"
                      >
                        View
                      </Link>
                      {(campaign.status === 'draft' || campaign.status === 'scheduled') ? (
                        <button
                          type="button"
                          onClick={() => handleSend(campaign)}
                          className="inline-flex h-9 items-center justify-center rounded-md border border-primary px-3 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                        >
                          Send Now
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => handleDelete(campaign)}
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
