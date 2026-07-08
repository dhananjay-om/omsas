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

export default function NewCollectionPage() {
  const { id: storeId } = useParams<{ id: string }>();
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [handle, setHandle] = useState('');
  const [handleEdited, setHandleEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'manual' | 'smart'>('manual');

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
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
    setFieldErrors({});
    setLoading(true);

    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      await browserSdk(token).createCollection(storeId, {
        title,
        handle,
        description: description || undefined,
        type,
      });
      router.push(`/stores/${storeId}/collections`);
    } catch (err) {
      const e = err as { errors?: Array<{ code: string; message: string; field?: string }> };
      const errors = e.errors ?? [];
      const fields: Record<string, string> = {};
      for (const error of errors) {
        if (error.field) fields[error.field] = error.message;
      }
      if (Object.keys(fields).length > 0) {
        setFieldErrors(fields);
      } else {
        setError(errors[0]?.message ?? 'Failed to create collection');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New Collection</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Group products into a collection.
        </p>
      </div>

      {error ? <Alert variant="destructive">{error}</Alert> : null}

      <form onSubmit={onSubmit} className="space-y-5">
        {/* Title */}
        <div className="space-y-2">
          <Label htmlFor="title">Title *</Label>
          <Input
            id="title"
            type="text"
            required
            placeholder="e.g. Summer Collection"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
          />
          {fieldErrors.title ? (
            <p className="text-xs text-destructive">{fieldErrors.title}</p>
          ) : null}
        </div>

        {/* Handle */}
        <div className="space-y-2">
          <Label htmlFor="handle">Handle (URL slug) *</Label>
          <Input
            id="handle"
            type="text"
            required
            placeholder="summer-collection"
            value={handle}
            onChange={(e) => handleHandleChange(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Lowercase letters, numbers, and hyphens only.
          </p>
          {fieldErrors.handle ? (
            <p className="text-xs text-destructive">{fieldErrors.handle}</p>
          ) : null}
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <textarea
            id="description"
            rows={3}
            placeholder="Describe this collection…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        {/* Type */}
        <div className="space-y-2">
          <Label htmlFor="type">Type</Label>
          <select
            id="type"
            value={type}
            onChange={(e) => setType(e.target.value as 'manual' | 'smart')}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="manual">Manual — add products by hand</option>
            <option value="smart">Smart — auto-populated by rules</option>
          </select>
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={loading}>
            {loading ? 'Creating…' : 'Create Collection'}
          </Button>
          <Link
            href={`/stores/${storeId}/collections`}
            className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
