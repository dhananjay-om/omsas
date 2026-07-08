'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { Product, ProductMedia, ProductVariant } from '@omsaas/shared-types';

// ---- Shared Confirm Dialog ----
function ConfirmDialog({
  open,
  title,
  message,
  onConfirm,
  onCancel,
  loading,
}: {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) cancelRef.current?.focus();
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-background rounded-lg shadow-xl border w-full max-w-sm p-6 space-y-4">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{message}</p>
        <div className="flex justify-end gap-2 pt-2">
          <Button ref={cancelRef} variant="outline" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={loading}>
            {loading ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ---- Product Info Section ----

interface ProductInfoProps {
  storeId: string;
  product: Product;
  onSaved: (updated: Product) => void;
}

function ProductInfoSection({ storeId, product, onSaved }: ProductInfoProps) {
  const [title, setTitle] = useState(product.title);
  const [handle, setHandle] = useState(product.handle);
  const [description, setDescription] = useState(product.description ?? '');
  const [status, setStatus] = useState<'draft' | 'active' | 'archived'>(product.status);
  const [vendor, setVendor] = useState(product.vendor ?? '');
  const [productType, setProductType] = useState(product.product_type ?? '');
  const [tags, setTags] = useState(product.tags.join(', '));
  const [seoTitle, setSeoTitle] = useState(product.seo_title ?? '');
  const [seoDescription, setSeoDescription] = useState(product.seo_description ?? '');

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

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
      const updated = await browserSdk(token).updateProduct(storeId, product.id, {
        title,
        handle,
        description: description || undefined,
        status,
        vendor: vendor || undefined,
        product_type: productType || undefined,
        tags: tagsArray,
        seo_title: seoTitle || undefined,
        seo_description: seoDescription || undefined,
      });
      onSaved(updated);
      setSaveSuccess(true);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setSaveError(e.errors?.[0]?.message ?? 'Failed to save product');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-medium">Product Info</h2>

      {saveSuccess ? <Alert>Product saved successfully.</Alert> : null}
      {saveError ? <Alert variant="destructive">{saveError}</Alert> : null}

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="pi-title">Title *</Label>
            <Input
              id="pi-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pi-handle">Handle *</Label>
            <Input
              id="pi-handle"
              type="text"
              required
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="pi-description">Description</Label>
          <textarea
            id="pi-description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="pi-status">Status</Label>
            <select
              id="pi-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as 'draft' | 'active' | 'archived')}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pi-vendor">Vendor</Label>
            <Input
              id="pi-vendor"
              type="text"
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pi-type">Product Type</Label>
            <Input
              id="pi-type"
              type="text"
              value={productType}
              onChange={(e) => setProductType(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="pi-tags">Tags</Label>
          <Input
            id="pi-tags"
            type="text"
            placeholder="summer, sale, new-arrival"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Comma-separated.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="pi-seo-title">SEO Title</Label>
            <Input
              id="pi-seo-title"
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pi-seo-desc">SEO Description</Label>
            <Input
              id="pi-seo-desc"
              type="text"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
            />
          </div>
        </div>

        <div>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save Product'}
          </Button>
        </div>
      </form>
    </section>
  );
}

// ---- Variants Section ----

interface VariantsSectionProps {
  storeId: string;
  productId: string;
  initialVariants: ProductVariant[];
}

function VariantsSection({ storeId, productId, initialVariants }: VariantsSectionProps) {
  const [variants, setVariants] = useState<ProductVariant[]>(initialVariants);
  const [addPrice, setAddPrice] = useState('');
  const [addSku, setAddSku] = useState('');
  const [addQty, setAddQty] = useState('');
  const [addImageUrl, setAddImageUrl] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function onAddVariant(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    setAdding(true);

    const token = readAccessToken();
    if (!token) return;

    try {
      const variant = await browserSdk(token).createVariant(storeId, productId, {
        price: parseFloat(addPrice),
        sku: addSku || undefined,
        inventory_quantity: addQty ? parseInt(addQty, 10) : undefined,
        image_url: addImageUrl || undefined,
      });
      setVariants((prev) => [...prev, variant]);
      setAddPrice('');
      setAddSku('');
      setAddQty('');
      setAddImageUrl('');
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setAddError(e.errors?.[0]?.message ?? 'Failed to add variant');
    } finally {
      setAdding(false);
    }
  }

  async function onDeleteVariant(variantId: string) {
    setDeleteError(null);
    setDeletingId(variantId);

    const token = readAccessToken();
    if (!token) return;

    try {
      await browserSdk(token).deleteVariant(storeId, productId, variantId);
      setVariants((prev) => prev.filter((v) => v.id !== variantId));
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setDeleteError(e.errors?.[0]?.message ?? 'Failed to delete variant');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-medium">Variants</h2>

      {deleteError ? <Alert variant="destructive">{deleteError}</Alert> : null}

      {variants.length === 0 ? (
        <p className="text-sm text-muted-foreground">No variants yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th className="px-4 py-3 font-medium">SKU</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Inventory</th>
                <th className="px-4 py-3 font-medium">Weight</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((v) => (
                <tr key={v.id} className="border-b last:border-0">
                  <td className="px-4 py-3 text-muted-foreground">{v.sku ?? '—'}</td>
                  <td className="px-4 py-3">${parseFloat(v.price).toFixed(2)}</td>
                  <td className="px-4 py-3">{v.inventory_quantity}</td>
                  <td className="px-4 py-3">
                    {v.weight ? `${v.weight} ${v.weight_unit}` : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={deletingId === v.id}
                      onClick={() => onDeleteVariant(v.id)}
                    >
                      {deletingId === v.id ? 'Deleting…' : 'Delete'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="border-t pt-4 space-y-3">
        <h3 className="text-sm font-medium">Add Variant</h3>
        {addError ? <Alert variant="destructive">{addError}</Alert> : null}
        <form onSubmit={onAddVariant} className="flex flex-wrap gap-3 items-end">
          <div className="space-y-1">
            <Label htmlFor="var-price" className="text-xs">Price *</Label>
            <Input
              id="var-price"
              type="number"
              min="0"
              step="0.01"
              required
              placeholder="0.00"
              value={addPrice}
              onChange={(e) => setAddPrice(e.target.value)}
              className="w-28"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="var-sku" className="text-xs">SKU</Label>
            <Input
              id="var-sku"
              type="text"
              placeholder="SKU"
              value={addSku}
              onChange={(e) => setAddSku(e.target.value)}
              className="w-32"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="var-qty" className="text-xs">Inventory Qty</Label>
            <Input
              id="var-qty"
              type="number"
              min="0"
              step="1"
              placeholder="0"
              value={addQty}
              onChange={(e) => setAddQty(e.target.value)}
              className="w-24"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="var-image" className="text-xs">Image URL</Label>
            <Input
              id="var-image"
              type="url"
              placeholder="https://..."
              value={addImageUrl}
              onChange={(e) => setAddImageUrl(e.target.value)}
              className="w-48"
            />
          </div>
          <Button type="submit" disabled={adding}>
            {adding ? 'Adding…' : 'Add Variant'}
          </Button>
        </form>
      </div>
    </section>
  );
}

// ---- Media Section ----

interface MediaSectionProps {
  storeId: string;
  productId: string;
  initialMedia: ProductMedia[];
}

function MediaSection({ storeId, productId, initialMedia }: MediaSectionProps) {
  const [media, setMedia] = useState<ProductMedia[]>(initialMedia);
  const [addUrl, setAddUrl] = useState('');
  const [addAlt, setAddAlt] = useState('');
  const [adding, setAdding] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductMedia | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [settingThumb, setSettingThumb] = useState<string | null>(null);

  async function onFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setAddError(null);
    setUploading(true);
    const token = readAccessToken();
    if (!token) return;
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i]!;
        setUploadProgress(`Uploading ${i + 1} of ${files.length}…`);
        const { url } = await browserSdk(token).uploadFile(storeId, file, 'products');
        const item = await browserSdk(token).addProductMedia(storeId, productId, {
          url,
          alt: file.name,
        });
        setMedia((prev) => [...prev, item]);
      }
    } catch (err) {
      const error = err as { errors?: Array<{ message: string }> };
      setAddError(error.errors?.[0]?.message ?? 'Upload failed');
    } finally {
      setUploading(false);
      setUploadProgress('');
      e.target.value = '';
    }
  }

  async function onAddMedia(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    setAdding(true);
    const token = readAccessToken();
    if (!token) return;
    try {
      const item = await browserSdk(token).addProductMedia(storeId, productId, {
        url: addUrl,
        alt: addAlt || undefined,
      });
      setMedia((prev) => [...prev, item]);
      setAddUrl('');
      setAddAlt('');
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setAddError(e.errors?.[0]?.message ?? 'Failed to add image');
    } finally {
      setAdding(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    const token = readAccessToken();
    if (!token) return;
    try {
      await browserSdk(token).deleteProductMedia(storeId, productId, deleteTarget.id);
      setMedia((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setDeleteError(e.errors?.[0]?.message ?? 'Failed to delete image');
    } finally {
      setDeleting(false);
    }
  }

  async function onSetThumbnail(mediaId: string) {
    setSettingThumb(mediaId);
    const token = readAccessToken();
    if (!token) return;
    try {
      const updated = await browserSdk(token).setProductThumbnail(storeId, productId, mediaId);
      setMedia(updated);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setAddError(e.errors?.[0]?.message ?? 'Failed to set thumbnail');
    } finally {
      setSettingThumb(null);
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-medium">Media</h2>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Image"
        message={`Are you sure you want to delete this image? This cannot be undone.`}
        onConfirm={confirmDelete}
        onCancel={() => { setDeleteTarget(null); setDeleteError(null); }}
        loading={deleting}
      />

      {deleteError ? <Alert variant="destructive">{deleteError}</Alert> : null}

      {media.length === 0 ? (
        <p className="text-sm text-muted-foreground">No images yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {media.map((m, idx) => (
            <div key={m.id} className={`group relative rounded-lg border overflow-hidden ${idx === 0 ? 'ring-2 ring-primary' : ''}`}>
              {idx === 0 && (
                <span className="absolute top-1 left-1 z-10 bg-primary text-primary-foreground text-[10px] font-semibold px-1.5 py-0.5 rounded">
                  Thumbnail
                </span>
              )}
              <div className="relative h-32 w-full">
                <Image
                  src={m.url}
                  alt={m.alt ?? ''}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
              <div className="p-2 space-y-1">
                <span className="block truncate text-xs text-muted-foreground">{m.alt ?? ''}</span>
                <div className="flex gap-1">
                  {idx !== 0 && (
                    <button
                      onClick={() => onSetThumbnail(m.id)}
                      disabled={settingThumb === m.id}
                      className="flex-1 text-[11px] border rounded px-1.5 py-0.5 hover:bg-muted disabled:opacity-50"
                    >
                      {settingThumb === m.id ? '…' : 'Set Thumbnail'}
                    </button>
                  )}
                  <button
                    onClick={() => setDeleteTarget(m)}
                    className="flex-1 text-[11px] border border-destructive text-destructive rounded px-1.5 py-0.5 hover:bg-destructive/10"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="border-t pt-4 space-y-3">
        <h3 className="text-sm font-medium">Add Images</h3>
        {addError ? <Alert variant="destructive">{addError}</Alert> : null}

        {/* Multi-file upload */}
        <div className="space-y-1">
          <Label className="text-xs">Upload from computer</Label>
          <label className="flex items-center gap-2 cursor-pointer">
            <span className={`inline-flex items-center px-3 py-1.5 rounded border text-sm font-medium ${uploading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-muted'}`}>
              {uploading ? uploadProgress || 'Uploading…' : 'Choose Files'}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              multiple
              disabled={uploading}
              className="sr-only"
              onChange={onFilesChange}
            />
            <span className="text-xs text-muted-foreground">JPG, PNG, WebP, GIF, AVIF — max 10MB each · multiple allowed</span>
          </label>
        </div>

        <p className="text-xs text-muted-foreground">Or add by URL:</p>
        <form onSubmit={onAddMedia} className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-48 space-y-1">
            <Label htmlFor="media-url" className="text-xs">Image URL *</Label>
            <Input
              id="media-url"
              type="url"
              required
              placeholder="https://example.com/image.jpg"
              value={addUrl}
              onChange={(e) => setAddUrl(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="media-alt" className="text-xs">Alt Text</Label>
            <Input
              id="media-alt"
              type="text"
              placeholder="Descriptive alt text"
              value={addAlt}
              onChange={(e) => setAddAlt(e.target.value)}
              className="w-48"
            />
          </div>
          <Button type="submit" disabled={adding}>
            {adding ? 'Adding…' : 'Add Image'}
          </Button>
        </form>
      </div>
    </section>
  );
}

// ---- Tax Section ----

interface TaxRate {
  id: string;
  name: string;
  hsn_code: string;
  rate: number;
  is_default: boolean;
}

interface ProductTaxProps {
  storeId: string;
  productId: string;
  initialTaxRateId?: string | null;
  initialIsTaxExempt?: boolean;
}

const TAX_API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';

function ProductTaxSection({
  storeId,
  productId,
  initialTaxRateId,
  initialIsTaxExempt,
}: ProductTaxProps) {
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [taxRateId, setTaxRateId] = useState<string>(initialTaxRateId ?? '');
  const [isTaxExempt, setIsTaxExempt] = useState(initialIsTaxExempt ?? false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;

    fetch(`${TAX_API_BASE}/api/v1/stores/${storeId}/tax/rates`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((j: { data?: TaxRate[] }) => setTaxRates(j.data ?? []))
      .catch(() => setTaxRates([]));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(false);

    const token = readAccessToken();
    if (!token) return;

    setSaving(true);
    try {
      const res = await fetch(
        `${TAX_API_BASE}/api/v1/stores/${storeId}/products/${productId}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            tax_rate_id: taxRateId || null,
            is_tax_exempt: isTaxExempt,
          }),
        },
      );

      if (!res.ok) {
        const j = (await res.json()) as { errors?: Array<{ message: string }> };
        throw new Error(j.errors?.[0]?.message ?? 'Failed to save tax settings');
      }

      setSaveSuccess(true);
    } catch (err) {
      setSaveError((err as Error).message ?? 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-medium">Tax</h2>

      {saveSuccess ? <Alert>Tax settings saved.</Alert> : null}
      {saveError ? <Alert variant="destructive">{saveError}</Alert> : null}

      <form onSubmit={handleSave} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="product-tax-rate">Tax Rate</Label>
          <select
            id="product-tax-rate"
            value={taxRateId}
            onChange={(e) => setTaxRateId(e.target.value)}
            className="w-full max-w-sm rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">No specific rate (use default)</option>
            {taxRates.map((r) => (
              <option key={r.id} value={r.id}>
                GST {r.rate}% — {r.name} (HSN {r.hsn_code})
              </option>
            ))}
          </select>
        </div>

        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={isTaxExempt}
            onChange={(e) => setIsTaxExempt(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-input"
          />
          <div>
            <p className="text-sm font-medium">Exempt from GST</p>
            <p className="text-xs text-muted-foreground">
              This product is not subject to GST (e.g., basic food, medicine).
            </p>
          </div>
        </label>

        <Button type="submit" size="sm" disabled={saving}>
          {saving ? 'Saving…' : 'Save Tax Settings'}
        </Button>
      </form>
    </section>
  );
}

// ---- Main Page ----

export default function ProductDetailPage() {
  const { id: storeId, productId } = useParams<{ id: string; productId: string }>();
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showDeleteProduct, setShowDeleteProduct] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [deleteProductError, setDeleteProductError] = useState<string | null>(null);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;
    browserSdk(token)
      .getProduct(storeId, productId)
      .then(setProduct)
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setLoadError(err.errors?.[0]?.message ?? 'Failed to load product');
      })
      .finally(() => setLoading(false));
  }, [storeId, productId]);

  async function handleDeleteProduct() {
    setDeletingProduct(true);
    setDeleteProductError(null);
    const token = readAccessToken();
    if (!token) return;
    try {
      await browserSdk(token).deleteProduct(storeId, productId);
      router.push(`/stores/${storeId}/products`);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setDeleteProductError(e.errors?.[0]?.message ?? 'Failed to delete product');
      setDeletingProduct(false);
      setShowDeleteProduct(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  if (loadError) {
    return <Alert variant="destructive">{loadError}</Alert>;
  }

  if (!product) return null;

  return (
    <div className="space-y-10">
      <ConfirmDialog
        open={showDeleteProduct}
        title="Delete Product"
        message={`Are you sure you want to delete "${product.title}"? All variants, images, and data will be permanently removed.`}
        onConfirm={handleDeleteProduct}
        onCancel={() => { setShowDeleteProduct(false); setDeleteProductError(null); }}
        loading={deletingProduct}
      />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={`/stores/${storeId}/products`}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← Products
          </Link>
          <h1 className="text-2xl font-semibold">{product.title}</h1>
        </div>
        <Button variant="destructive" size="sm" onClick={() => setShowDeleteProduct(true)}>
          Delete Product
        </Button>
      </div>

      {deleteProductError ? <Alert variant="destructive">{deleteProductError}</Alert> : null}

      <ProductInfoSection
        storeId={storeId}
        product={product}
        onSaved={setProduct}
      />

      <div className="border-t pt-8">
        <VariantsSection
          storeId={storeId}
          productId={product.id}
          initialVariants={product.variants ?? []}
        />
      </div>

      <div className="border-t pt-8">
        <MediaSection
          storeId={storeId}
          productId={product.id}
          initialMedia={product.media ?? []}
        />
      </div>

      <div className="border-t pt-8">
        <ProductTaxSection
          storeId={storeId}
          productId={product.id}
          initialTaxRateId={(product as Product & { tax_rate_id?: string | null }).tax_rate_id}
          initialIsTaxExempt={
            (product as Product & { is_tax_exempt?: boolean }).is_tax_exempt ?? false
          }
        />
      </div>
    </div>
  );
}
