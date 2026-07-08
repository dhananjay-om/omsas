'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { BlogPost } from '@omsaas/shared-types';

export default function EditBlogPostPage() {
  const { id: storeId, postId } = useParams<{ id: string; postId: string }>();
  const router = useRouter();

  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [handle, setHandle] = useState('');
  const [author, setAuthor] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [tags, setTags] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');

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
      .getBlogPost(storeId, postId)
      .then((p) => {
        setPost(p);
        setTitle(p.title);
        setHandle(p.handle);
        setAuthor(p.author);
        setExcerpt(p.excerpt ?? '');
        setBodyHtml(''); // body_html not in GET response — edit from scratch
        setStatus(p.status);
        setTags(p.tags.join(', '));
        setCoverImageUrl(p.cover_image_url ?? '');
      })
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setLoadError(err.errors?.[0]?.message ?? 'Failed to load blog post');
      })
      .finally(() => setLoading(false));
  }, [storeId, postId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(false);
    setSaving(true);

    const token = readAccessToken();
    if (!token) return;

    const tagsArray = tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      const updated = await browserSdk(token).updateBlogPost(storeId, postId, {
        title,
        handle,
        author,
        excerpt: excerpt || undefined,
        body_html: bodyHtml || undefined,
        status,
        tags: tagsArray,
        cover_image_url: coverImageUrl || undefined,
      });
      setPost(updated);
      setSaveSuccess(true);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setSaveError(e.errors?.[0]?.message ?? 'Failed to save post');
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
      await browserSdk(token).deleteBlogPost(storeId, postId);
      router.push(`/stores/${storeId}/blog`);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setDeleteError(e.errors?.[0]?.message ?? 'Failed to delete post');
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (loadError) return <Alert variant="destructive">{loadError}</Alert>;
  if (!post) return null;

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/stores/${storeId}/blog`}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Blog Posts
        </Link>
        <h1 className="text-2xl font-semibold">Edit Post</h1>
      </div>

      {saveSuccess ? <Alert>Post saved successfully.</Alert> : null}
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
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="author">Author *</Label>
            <Input
              id="author"
              type="text"
              required
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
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
        </div>

        <div className="space-y-2">
          <Label htmlFor="excerpt">Excerpt</Label>
          <textarea
            id="excerpt"
            rows={3}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="body">Body HTML</Label>
          <textarea
            id="body"
            rows={14}
            placeholder="<p>Leave blank to keep existing content unchanged…</p>"
            value={bodyHtml}
            onChange={(e) => setBodyHtml(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
          <p className="text-xs text-muted-foreground">Leave blank to keep existing body content.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="tags">Tags</Label>
          <Input
            id="tags"
            type="text"
            placeholder="news, tutorial, update"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Comma-separated list of tags.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="cover">Cover Image URL</Label>
          <Input
            id="cover"
            type="url"
            placeholder="https://example.com/cover.jpg"
            value={coverImageUrl}
            onChange={(e) => setCoverImageUrl(e.target.value)}
          />
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save Post'}
          </Button>
          <Link
            href={`/stores/${storeId}/blog`}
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
                {deleting ? 'Deleting…' : 'Yes, Delete Post'}
              </Button>
              <Button variant="outline" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="destructive" onClick={onDelete}>
            Delete Post
          </Button>
        )}
      </div>
    </div>
  );
}
