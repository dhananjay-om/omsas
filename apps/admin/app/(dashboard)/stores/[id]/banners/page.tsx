'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { ThemeBanner } from '@omsaas/shared-types';

const TEXT_POSITION_OPTIONS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
] as const;

type TextPosition = 'left' | 'center' | 'right';

// ─── Image upload helper ──────────────────────────────────────────────────────
async function uploadImage(
  storeId: string,
  file: File,
  token: string,
): Promise<{ key: string; url: string }> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000'}/api/v1/stores/${storeId}/upload`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    },
  );
  const json = (await res.json()) as {
    data?: { key: string; url: string };
    errors?: Array<{ message: string }>;
  };
  if (!res.ok) throw new Error(json.errors?.[0]?.message ?? 'Upload failed');
  return json.data!;
}

// ─── Default form state ───────────────────────────────────────────────────────
const EMPTY_FORM = {
  image_url: '',
  mobile_image_url: '',
  title: '',
  subtitle: '',
  cta_text: '',
  cta_url: '',
  text_position: 'center' as TextPosition,
  is_active: true,
};

export default function BannersPage() {
  const { id: storeId } = useParams<{ id: string }>();

  const [banners, setBanners] = useState<ThemeBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create form state
  const [form, setForm] = useState(EMPTY_FORM);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [mobileUploading, setMobileUploading] = useState(false);
  const [mobileUploadError, setMobileUploadError] = useState<string | null>(null);

  // Per-row action tracking
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    fetchBanners();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  function fetchBanners() {
    const token = readAccessToken();
    if (!token) return;
    setLoading(true);
    browserSdk(token)
      .listThemeBanners(storeId)
      .then(setBanners)
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load banners');
      })
      .finally(() => setLoading(false));
  }

  // ─── Toggle active ──────────────────────────────────────────────────────────
  async function onToggle(banner: ThemeBanner) {
    setActionError(null);
    setTogglingId(banner.id);
    const token = readAccessToken();
    if (!token) return;
    try {
      const updated = await browserSdk(token).updateThemeBanner(storeId, banner.id, {
        is_active: !banner.is_active,
      });
      setBanners((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setActionError(e.errors?.[0]?.message ?? 'Failed to update banner');
    } finally {
      setTogglingId(null);
    }
  }

  // ─── Delete ─────────────────────────────────────────────────────────────────
  async function onDelete(bannerId: string) {
    setActionError(null);
    setDeletingId(bannerId);
    const token = readAccessToken();
    if (!token) return;
    try {
      await browserSdk(token).deleteThemeBanner(storeId, bannerId);
      setBanners((prev) => prev.filter((b) => b.id !== bannerId));
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setActionError(e.errors?.[0]?.message ?? 'Failed to delete banner');
    } finally {
      setDeletingId(null);
    }
  }

  // ─── Create ─────────────────────────────────────────────────────────────────
  async function onCreateBanner(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    const token = readAccessToken();
    if (!token) return;
    try {
      const banner = await browserSdk(token).createThemeBanner(storeId, {
        image_url: form.image_url,
        mobile_image_url: form.mobile_image_url || undefined,
        title: form.title || undefined,
        subtitle: form.subtitle || undefined,
        cta_text: form.cta_text || undefined,
        cta_url: form.cta_url || undefined,
        text_position: form.text_position,
        is_active: form.is_active,
      });
      setBanners((prev) => [...prev, banner]);
      setForm(EMPTY_FORM);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setCreateError(e.errors?.[0]?.message ?? 'Failed to create banner');
    } finally {
      setCreating(false);
    }
  }

  function setField<K extends keyof typeof EMPTY_FORM>(key: K, value: (typeof EMPTY_FORM)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  // ─── Desktop image upload ───────────────────────────────────────────────────
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const token = readAccessToken();
      if (!token) return;
      const result = await uploadImage(storeId, file, token);
      setForm((prev) => ({ ...prev, image_url: result.url }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  // ─── Mobile image upload ────────────────────────────────────────────────────
  async function handleMobileFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMobileUploadError(null);
    setMobileUploading(true);
    try {
      const token = readAccessToken();
      if (!token) return;
      const result = await uploadImage(storeId, file, token);
      setForm((prev) => ({ ...prev, mobile_image_url: result.url }));
    } catch (err) {
      setMobileUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setMobileUploading(false);
      e.target.value = '';
    }
  }

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold">Banners</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage hero slider images shown on your store&apos;s homepage. Active banners appear in
          the slider in order.
        </p>
        <p className="mt-2 text-xs text-muted-foreground rounded-md border border-dashed px-3 py-2 inline-block">
          Images are served from wherever you host them. For best results use 1440&times;600px
          images.
        </p>
      </div>

      {error ? <Alert variant="destructive">{error}</Alert> : null}
      {actionError ? <Alert variant="destructive">{actionError}</Alert> : null}

      {/* Banner list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="animate-pulse h-14 rounded-lg bg-muted" />
          ))}
        </div>
      ) : banners.length === 0 ? (
        <div className="rounded-lg border bg-card p-10 text-center">
          <p className="text-muted-foreground">No banners yet. Add your first banner below.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th className="px-4 py-3 font-medium">Preview</th>
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Position</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {banners.map((banner) => (
                <tr key={banner.id} className="border-b last:border-0 hover:bg-muted/20">
                  {/* Thumbnail */}
                  <td className="px-4 py-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={banner.image_url}
                      alt={banner.title ?? 'Banner'}
                      className="h-10 w-20 rounded object-cover border"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </td>

                  {/* Title */}
                  <td className="px-4 py-3 font-medium">
                    {banner.title ?? <span className="text-muted-foreground italic">Untitled</span>}
                  </td>

                  {/* Position */}
                  <td className="px-4 py-3 text-muted-foreground">{banner.position}</td>

                  {/* Status badge */}
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        banner.is_active
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {banner.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={togglingId === banner.id || deletingId === banner.id}
                        onClick={() => onToggle(banner)}
                      >
                        {togglingId === banner.id
                          ? 'Saving…'
                          : banner.is_active
                            ? 'Deactivate'
                            : 'Activate'}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={deletingId === banner.id || togglingId === banner.id}
                        onClick={() => onDelete(banner.id)}
                      >
                        {deletingId === banner.id ? 'Deleting…' : 'Delete'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add banner form */}
      <div className="rounded-lg border p-6 space-y-4">
        <h2 className="text-base font-medium">Add Banner</h2>
        {createError ? <Alert variant="destructive">{createError}</Alert> : null}

        <form onSubmit={onCreateBanner} className="space-y-4">
          {/* Row 1: image URLs */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="banner-image-url">Image *</Label>
              <div className="flex gap-2">
                <Input
                  id="banner-image-url"
                  type="text"
                  required
                  placeholder="https://cdn.example.com/banner.jpg"
                  value={form.image_url}
                  onChange={(e) => setField('image_url', e.target.value)}
                />
                <label
                  htmlFor="file-upload"
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-input bg-background text-sm font-medium cursor-pointer transition-colors hover:bg-muted whitespace-nowrap ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  {uploading ? 'Uploading…' : 'Choose File'}
                  <input
                    id="file-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    className="sr-only"
                    onChange={handleFileChange}
                    disabled={uploading}
                  />
                </label>
              </div>
              {uploadError && <p className="text-xs text-red-500">{uploadError}</p>}
              {form.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={form.image_url}
                  alt="Preview"
                  className="mt-2 h-20 w-auto rounded-md border object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="banner-mobile-image-url">Mobile Image</Label>
              <div className="flex gap-2">
                <Input
                  id="banner-mobile-image-url"
                  type="text"
                  placeholder="https://cdn.example.com/banner-mobile.jpg"
                  value={form.mobile_image_url}
                  onChange={(e) => setField('mobile_image_url', e.target.value)}
                />
                <label
                  htmlFor="mobile-file-upload"
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-input bg-background text-sm font-medium cursor-pointer transition-colors hover:bg-muted whitespace-nowrap ${mobileUploading ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  {mobileUploading ? 'Uploading…' : 'Choose File'}
                  <input
                    id="mobile-file-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    className="sr-only"
                    onChange={handleMobileFileChange}
                    disabled={mobileUploading}
                  />
                </label>
              </div>
              {mobileUploadError && <p className="text-xs text-red-500">{mobileUploadError}</p>}
              {form.mobile_image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={form.mobile_image_url}
                  alt="Mobile Preview"
                  className="mt-2 h-20 w-auto rounded-md border object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              )}
            </div>
          </div>

          {/* Row 2: title + subtitle */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="banner-title">Title</Label>
              <Input
                id="banner-title"
                type="text"
                placeholder="e.g. Summer Sale"
                value={form.title}
                onChange={(e) => setField('title', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="banner-subtitle">Subtitle</Label>
              <Input
                id="banner-subtitle"
                type="text"
                placeholder="e.g. Up to 50% off"
                value={form.subtitle}
                onChange={(e) => setField('subtitle', e.target.value)}
              />
            </div>
          </div>

          {/* Row 3: CTA text + CTA URL */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="banner-cta-text">CTA Text</Label>
              <Input
                id="banner-cta-text"
                type="text"
                placeholder="e.g. Shop Now"
                value={form.cta_text}
                onChange={(e) => setField('cta_text', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="banner-cta-url">CTA URL</Label>
              <Input
                id="banner-cta-url"
                type="url"
                placeholder="https://yourstore.com/collections/sale"
                value={form.cta_url}
                onChange={(e) => setField('cta_url', e.target.value)}
              />
            </div>
          </div>

          {/* Row 4: text position + active toggle */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="banner-text-position">Text Position</Label>
              <select
                id="banner-text-position"
                value={form.text_position}
                onChange={(e) => setField('text_position', e.target.value as TextPosition)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {TEXT_POSITION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end pb-0.5">
              <label htmlFor="banner-active" className="flex items-center gap-2 cursor-pointer">
                <input
                  id="banner-active"
                  type="checkbox"
                  className="h-4 w-4 rounded border-input accent-primary"
                  checked={form.is_active}
                  onChange={(e) => setField('is_active', e.target.checked)}
                />
                <span className="text-sm font-medium leading-none">Active</span>
              </label>
            </div>
          </div>

          <Button type="submit" disabled={creating}>
            {creating ? 'Adding…' : 'Add Banner'}
          </Button>
        </form>
      </div>
    </div>
  );
}
