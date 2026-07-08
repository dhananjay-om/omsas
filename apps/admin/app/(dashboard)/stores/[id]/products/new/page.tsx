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

export default function NewProductPage() {
  const { id: storeId } = useParams<{ id: string }>();
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [handle, setHandle] = useState('');
  const [handleEdited, setHandleEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'draft' | 'active' | 'archived'>('draft');
  const [vendor, setVendor] = useState('');
  const [productType, setProductType] = useState('');
  const [tags, setTags] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [sku, setSku] = useState('');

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

    const tagsArray = tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      const client = browserSdk(token);
      const product = await client.createProduct(storeId, {
        title,
        handle,
        description: description || undefined,
        status,
        vendor: vendor || undefined,
        product_type: productType || undefined,
        tags: tagsArray,
        category_id: categoryId || undefined,
      });

      if (price) {
        try {
          await client.createVariant(storeId, product.id, {
            price: parseFloat(price),
            sku: sku || undefined,
          });
        } catch {
          // Variant creation failure is non-fatal; product is already created
        }
      }

      router.push(`/stores/${storeId}/products`);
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
        setError(errors[0]?.message ?? 'Failed to create product');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Add Product</h1>
        <p className="mt-1 text-sm text-muted-foreground">Create a new product for your store.</p>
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
            placeholder="e.g. Classic White T-Shirt"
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
            placeholder="classic-white-t-shirt"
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
            rows={4}
            placeholder="Describe your product…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        {/* Status */}
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'draft' | 'active' | 'archived')}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {/* Vendor & Product Type */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="vendor">Vendor</Label>
            <Input
              id="vendor"
              type="text"
              placeholder="e.g. Acme Corp"
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="productType">Product Type</Label>
            <Input
              id="productType"
              type="text"
              placeholder="e.g. Apparel"
              value={productType}
              onChange={(e) => setProductType(e.target.value)}
            />
          </div>
        </div>

        {/* Tags */}
        <div className="space-y-2">
          <Label htmlFor="tags">Tags</Label>
          <Input
            id="tags"
            type="text"
            placeholder="summer, sale, new-arrival"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Comma-separated list of tags.</p>
        </div>

        {/* Category ID */}
        <div className="space-y-2">
          <Label htmlFor="categoryId">Category ID</Label>
          <Input
            id="categoryId"
            type="text"
            placeholder="UUID of the category (optional)"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          />
          {fieldErrors.category_id ? (
            <p className="text-xs text-destructive">{fieldErrors.category_id}</p>
          ) : null}
        </div>

        {/* Price & SKU (first variant) */}
        <div className="rounded-lg border p-4 space-y-4">
          <h2 className="text-sm font-medium">First Variant (optional)</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="price">Price</Label>
              <Input
                id="price"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sku">SKU</Label>
              <Input
                id="sku"
                type="text"
                placeholder="e.g. SHIRT-WHT-M"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            A price is required to create the initial variant.
          </p>
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={loading}>
            {loading ? 'Creating…' : 'Create Product'}
          </Button>
          <Link
            href={`/stores/${storeId}/products`}
            className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
