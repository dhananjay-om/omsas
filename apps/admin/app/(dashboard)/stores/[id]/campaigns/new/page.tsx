'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { browserSdk, readAccessToken } from '@/lib/sdk';

export default function NewCampaignPage() {
  const { id: storeId } = useParams<{ id: string }>();
  const router = useRouter();

  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [scheduleAt, setScheduleAt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(schedule: boolean) {
    if (!name || !subject || !bodyHtml) {
      setError('Campaign name, subject, and body are required.');
      return;
    }
    if (schedule && !scheduleAt) {
      setError('A scheduled date/time is required to schedule the campaign.');
      return;
    }

    const token = readAccessToken();
    if (!token) return;
    setError(null);
    setSubmitting(true);

    try {
      await browserSdk(token).createCampaign(storeId, {
        name,
        subject,
        body_html: bodyHtml,
        scheduled_at: schedule && scheduleAt ? new Date(scheduleAt).toISOString() : undefined,
      });
      router.push(`/stores/${storeId}/campaigns`);
    } catch (err: unknown) {
      const apiErr = err as { errors?: Array<{ message: string }> };
      setError(apiErr.errors?.[0]?.message ?? 'Failed to create campaign');
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-semibold">New Campaign</h1>

      {error ? <Alert variant="destructive">{error}</Alert> : null}

      <div className="rounded-lg border bg-card p-4 space-y-4">
        <div className="space-y-1">
          <label htmlFor="campaign-name" className="text-sm font-medium">
            Campaign Name
          </label>
          <input
            id="campaign-name"
            type="text"
            required
            placeholder="Summer Sale Announcement"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="campaign-subject" className="text-sm font-medium">
            Subject
          </label>
          <input
            id="campaign-subject"
            type="text"
            required
            placeholder="Don't miss our summer sale!"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="campaign-body" className="text-sm font-medium">
            Body HTML
          </label>
          <textarea
            id="campaign-body"
            required
            rows={12}
            placeholder="<h1>Hello!</h1><p>Here's what's on sale...</p>"
            value={bodyHtml}
            onChange={(e) => setBodyHtml(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="campaign-schedule" className="text-sm font-medium">
            Schedule At{' '}
            <span className="text-muted-foreground">(optional — leave blank to save as draft)</span>
          </label>
          <input
            id="campaign-schedule"
            type="datetime-local"
            value={scheduleAt}
            onChange={(e) => setScheduleAt(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => submit(false)}
            className="inline-flex h-9 items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
          >
            {submitting ? 'Saving…' : 'Save as Draft'}
          </button>
          <button
            type="button"
            disabled={submitting || !scheduleAt}
            onClick={() => submit(true)}
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {submitting ? 'Scheduling…' : 'Schedule'}
          </button>
        </div>
      </div>
    </div>
  );
}
