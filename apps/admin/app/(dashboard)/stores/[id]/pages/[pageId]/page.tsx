'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { Page } from '@omsaas/shared-types';

export default function EditCmsPagePage() {
  const { id: storeId, pageId } = useParams<{ id: string; pageId: string }>();
  const router = useRouter();

  const [page, setPage] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [handle, setHandle] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;
    browserSdk(token)
      .getPage(storeId, pageId)
      .then((p) => {
        setPage(p);
        setTitle(p.title);
        setHandle(p.handle);
        setBodyHtml(p.body_html ?? '');
        setStatus(p.status);
        // seo_title and seo_description are write-only fields (not returned in GET)
      })
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setLoadError(err.errors?.[0]?.message ?? 'Failed to load page');
      })
      .finally(() => setLoading(false));
  }, [storeId, pageId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(false);
    setSaving(true);

    const token = readAccessToken();
    if (!token) return;

    try {
      const updated = await browserSdk(token).updatePage(storeId, pageId, {
        title,
        handle,
        body_html: bodyHtml || undefined,
        status,
        seo_title: seoTitle || undefined,
        seo_description: seoDescription || undefined,
        published: status === 'published',
      });
      setPage(updated);
      setSaveSuccess(true);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setSaveError(e.errors?.[0]?.message ?? 'Failed to save page');
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleteError(null);
    setDeleting(true);

    const token = readAccessToken();
    if (!token) return;

    try {
      await browserSdk(token).deletePage(storeId, pageId);
      router.push(`/stores/${storeId}/pages`);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setDeleteError(e.errors?.[0]?.message ?? 'Failed to delete page');
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (loadError) return <Alert variant="destructive">{loadError}</Alert>;
  if (!page) return null;

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/stores/${storeId}/pages`}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Pages
        </Link>
        <h1 className="text-2xl font-semibold">Edit Page</h1>
      </div>

      {saveSuccess ? <Alert>Page saved successfully.</Alert> : null}
      {saveError ? <Alert variant="destructive">{saveError}</Alert> : null}

      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="title">Title *</Label>
          <Input
            id="title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="handle">Handle (URL slug) *</Label>
          <Input
            id="handle"
            type="text"
            required
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Lowercase letters, numbers, and hyphens only.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="body">Body HTML</Label>
          <textarea
            id="body"
            rows={12}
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
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="seo-desc">SEO Description</Label>
            <textarea
              id="seo-desc"
              rows={3}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save Page'}
          </Button>
          <Link
            href={`/stores/${storeId}/pages`}
            className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Cancel
          </Link>
        </div>
      </form>

      <div className="border-t pt-6 space-y-3">
        <h2 className="text-sm font-medium text-destructive">Danger Zone</h2>
        {deleteError ? <Alert variant="destructive">{deleteError}</Alert> : null}
        {confirmDelete ? (
          <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-4 space-y-3">
            <p className="text-sm text-destructive font-medium">
              Are you sure? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <Button variant="destructive" disabled={deleting} onClick={onDelete}>
                {deleting ? 'Deleting…' : 'Yes, Delete Page'}
              </Button>
              <Button variant="outline" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="destructive" onClick={onDelete}>
            Delete Page
          </Button>
        )}
      </div>
    </div>
  );
}
