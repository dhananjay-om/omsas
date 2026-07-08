'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { Collection, Product } from '@omsaas/shared-types';

export default function EditCollectionPage() {
  const { id: storeId, collectionId } = useParams<{ id: string; collectionId: string }>();
  const router = useRouter();

  const [collection, setCollection] = useState<Collection | null>(null);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [collectionProductIds, setCollectionProductIds] = useState<Set<string>>(new Set());

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [handle, setHandle] = useState('');

  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // ── Load data ─────────────────────────────────────────────────────────────

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;

    Promise.all([
      browserSdk(token).getCollection(storeId, collectionId),
      browserSdk(token).listProducts(storeId),
      browserSdk(token).listCollectionProducts(storeId, collectionId),
    ])
      .then(([col, productsRes, colProducts]) => {
        setCollection(col);
        setTitle(col.title);
        setDescription(col.description ?? '');
        setHandle(col.handle);

        const products = Array.isArray(productsRes)
          ? productsRes
          : (productsRes as { data?: Product[] }).data ?? [];
        setAllProducts(products);

        const inCollection = Array.isArray(colProducts)
          ? colProducts
          : (colProducts as { data?: Product[] }).data ?? [];
        setCollectionProductIds(new Set(inCollection.map((p: Product) => p.id)));
      })
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load collection');
      })
      .finally(() => setLoading(false));
  }, [storeId, collectionId]);

  // ── Save details ──────────────────────────────────────────────────────────

  async function handleSave() {
    const token = readAccessToken();
    if (!token || !collection) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await browserSdk(token).updateCollection(storeId, collectionId, {
        title,
        description: description || undefined,
        handle,
      });
      setCollection(updated);
      setSuccess('Collection saved.');
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setError(e.errors?.[0]?.message ?? 'Failed to save.');
    } finally {
      setSaving(false);
    }
  }

  // ── Publish / Unpublish ───────────────────────────────────────────────────

  async function handleTogglePublish() {
    const token = readAccessToken();
    if (!token || !collection) return;
    setToggling(true);
    setError(null);
    setSuccess(null);
    const isPublished = !!collection.published_at;
    try {
      const updated = await browserSdk(token).updateCollection(storeId, collectionId, {
        published: !isPublished,
      });
      setCollection(updated);
      setSuccess(isPublished ? 'Collection unpublished.' : 'Collection published and visible on storefront.');
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setError(e.errors?.[0]?.message ?? 'Failed to update status.');
    } finally {
      setToggling(false);
    }
  }

  // ── Add / Remove product ──────────────────────────────────────────────────

  async function handleToggleProduct(productId: string) {
    const token = readAccessToken();
    if (!token) return;
    const isIn = collectionProductIds.has(productId);
    try {
      if (isIn) {
        await browserSdk(token).removeProductFromCollection(storeId, collectionId, productId);
        setCollectionProductIds((prev) => {
          const next = new Set(prev);
          next.delete(productId);
          return next;
        });
      } else {
        await browserSdk(token).addProductToCollection(storeId, collectionId, productId);
        setCollectionProductIds((prev) => new Set(prev).add(productId));
      }
      setSuccess(isIn ? 'Product removed from collection.' : 'Product added to collection.');
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setError(e.errors?.[0]?.message ?? 'Failed to update products.');
    }
  }

  // ── Delete ────────────────────────────────────────────────────────────────

  async function handleDelete() {
    if (!confirm('Delete this collection? This cannot be undone.')) return;
    const token = readAccessToken();
    if (!token) return;
    setDeleting(true);
    try {
      await browserSdk(token).deleteCollection(storeId, collectionId);
      router.push(`/stores/${storeId}/collections`);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setError(e.errors?.[0]?.message ?? 'Failed to delete.');
      setDeleting(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading) {
    return <p className="text-sm text-muted-foreground p-6">Loading…</p>;
  }

  if (!collection) {
    return (
      <div className="p-6">
        <Alert variant="destructive">Collection not found.</Alert>
        <Link href={`/stores/${storeId}/collections`} className="mt-4 inline-block text-sm text-primary hover:underline">
          ← Back to collections
        </Link>
      </div>
    );
  }

  const isPublished = !!collection.published_at;

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href={`/stores/${storeId}/collections`}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← Collections
          </Link>
          <span className="text-muted-foreground">/</span>
          <h1 className="text-xl font-semibold">{collection.title}</h1>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              isPublished
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {isPublished ? 'Published' : 'Draft'}
          </span>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleTogglePublish()}
            disabled={toggling}
          >
            {toggling
              ? 'Updating…'
              : isPublished
              ? 'Unpublish'
              : 'Publish'}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => void handleDelete()}
            disabled={deleting}
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </div>

      {/* Alerts */}
      {error ? <Alert variant="destructive">{error}</Alert> : null}
      {success ? (
        <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {success}
        </div>
      ) : null}

      {/* Publish callout for draft */}
      {!isPublished && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <strong>This collection is a draft.</strong> Click <strong>Publish</strong> to make it visible on your storefront.
        </div>
      )}

      {/* Details form */}
      <div className="rounded-lg border bg-card p-6 space-y-4">
        <h2 className="font-medium">Details</h2>

        <div className="space-y-1">
          <label className="text-sm font-medium">Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium">Handle (URL slug)</label>
          <input
            type="text"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-ring"
          />
          <p className="text-xs text-muted-foreground">Used in the storefront URL: /collections/{handle}</p>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <Button onClick={() => void handleSave()} disabled={saving}>
          {saving ? 'Saving…' : 'Save Changes'}
        </Button>
      </div>

      {/* Products in this collection */}
      <div className="rounded-lg border bg-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">Products</h2>
          <span className="text-sm text-muted-foreground">{collectionProductIds.size} product{collectionProductIds.size !== 1 ? 's' : ''}</span>
        </div>

        {allProducts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No products in this store yet.{' '}
            <Link href={`/stores/${storeId}/products/new`} className="text-primary hover:underline">
              Add a product
            </Link>
          </p>
        ) : (
          <div className="divide-y rounded-md border">
            {allProducts.map((product) => {
              const isIn = collectionProductIds.has(product.id);
              return (
                <div key={product.id} className="flex items-center justify-between px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{product.title}</p>
                    <p className="text-xs text-muted-foreground">{product.handle}</p>
                  </div>
                  <button
                    onClick={() => void handleToggleProduct(product.id)}
                    className={`ml-4 shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      isIn
                        ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                        : 'border-input bg-background hover:bg-muted'
                    }`}
                  >
                    {isIn ? 'Remove' : 'Add'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
