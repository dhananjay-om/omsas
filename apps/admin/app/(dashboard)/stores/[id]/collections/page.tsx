'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { Collection, CollectionType } from '@omsaas/shared-types';

const TYPE_BADGE: Record<CollectionType, string> = {
  manual: 'bg-blue-100 text-blue-700',
  smart: 'bg-purple-100 text-purple-700',
};

export default function CollectionsPage() {
  const { id: storeId } = useParams<{ id: string }>();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;
    browserSdk(token)
      .listCollections(storeId)
      .then(setCollections)
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load collections');
      })
      .finally(() => setLoading(false));
  }, [storeId]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Collections</h1>
        <Link
          href={`/stores/${storeId}/collections/new`}
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          New Collection
        </Link>
      </div>

      {error ? <Alert variant="destructive">{error}</Alert> : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : collections.length === 0 ? (
        <div className="rounded-lg border bg-card p-10 text-center">
          <p className="text-muted-foreground">No collections yet.</p>
          <Link
            href={`/stores/${storeId}/collections/new`}
            className="mt-4 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            New Collection
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Handle</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Products</th>
                <th className="px-4 py-3 font-medium">Published</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {collections.map((collection) => (
                <tr key={collection.id} className="border-b last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{collection.title}</td>
                  <td className="px-4 py-3 text-muted-foreground">{collection.handle}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_BADGE[collection.type]}`}
                    >
                      {collection.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {collection.product_count ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    {collection.published_at ? (
                      <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                        Published
                      </span>
                    ) : (
                      <span className="inline-block rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                        Draft
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/stores/${storeId}/collections/${collection.id}`}
                      className="text-sm text-primary hover:underline"
                    >
                      Edit
                    </Link>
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
