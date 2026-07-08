'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';

function deriveHandle(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

export default function NewCmsPagePage() {
  const { id: storeId } = useParams<{ id: string }>();
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [handle, setHandle] = useState('');
  const [handleEdited, setHandleEdited] = useState(false);
  const [bodyHtml, setBodyHtml] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!handleEdited) {
      setHandle(deriveHandle(value));
    }
  }

  function handleHandleChange(value: string) {
    setHandleEdited(true);
    setHandle(deriveHandle(value));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      await browserSdk(token).createPage(storeId, {
        title,
        handle,
        body_html: bodyHtml || undefined,
        status,
        seo_title: seoTitle || undefined,
        seo_description: seoDescription || undefined,
      });
      router.push(`/stores/${storeId}/pages`);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setError(e.errors?.[0]?.message ?? 'Failed to create page');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/stores/${storeId}/pages`}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Pages
        </Link>
        <h1 className="text-2xl font-semibold">New Page</h1>
      </div>

      {error ? <Alert variant="destructive">{error}</Alert> : null}

      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="title">Title *</Label>
          <Input
            id="title"
            type="text"
            required
            placeholder="e.g. About Us"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="handle">Handle (URL slug) *</Label>
          <Input
            id="handle"
            type="text"
            required
            placeholder="about-us"
            value={handle}
            onChange={(e) => handleHandleChange(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Lowercase letters, numbers, and hyphens only.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="body">Body HTML</Label>
          <textarea
            id="body"
            rows={12}
            placeholder="<p>Page content goes here…</p>"
            value={bodyHtml}
            onChange={(e) => setBodyHtml(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>

        <div className="rounded-lg border p-4 space-y-4">
          <h2 className="text-sm font-medium">SEO</h2>
          <div className="space-y-2">
            <Label htmlFor="seo-title">SEO Title</Label>
            <Input
              id="seo-title"
              type="text"
              placeholder="Overrides page title in search results"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="seo-desc">SEO Description</Label>
            <textarea
              id="seo-desc"
              rows={3}
              placeholder="Brief description for search engines…"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={loading}>
            {loading ? 'Creating…' : 'Create Page'}
          </Button>
          <Link
            href={`/stores/${storeId}/pages`}
            className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
