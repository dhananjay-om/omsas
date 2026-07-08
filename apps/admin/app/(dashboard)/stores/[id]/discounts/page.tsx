'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { Discount, CreateDiscountRequest } from '@omsaas/shared-types';

// ---- Helpers ----

type DiscountStatus = 'active' | 'scheduled' | 'expired' | 'inactive';

function getDiscountStatus(d: Discount): DiscountStatus {
  if (!d.is_active) return 'inactive';
  const now = new Date();
  if (d.starts_at && new Date(d.starts_at) > now) return 'scheduled';
  if (d.ends_at && new Date(d.ends_at) < now) return 'expired';
  return 'active';
}

const STATUS_BADGE: Record<DiscountStatus, string> = {
  active: 'bg-green-100 text-green-700',
  scheduled: 'bg-blue-100 text-blue-700',
  expired: 'bg-gray-100 text-gray-700',
  inactive: 'bg-red-100 text-red-700',
};

function formatValue(d: Discount): string {
  if (d.type === 'free_shipping') return 'Free shipping';
  if (d.type === 'percentage') return `${d.value}% off`;
  return `₹${d.value} off`;
}

function formatScope(d: Discount): string {
  if (d.scope === 'order') return 'Entire order';
  if (d.scope === 'products') {
    const count = d._count?.products ?? d.products?.length ?? 0;
    return `${count} product${count !== 1 ? 's' : ''}`;
  }
  const count = d._count?.collections ?? d.collections?.length ?? 0;
  return `${count} collection${count !== 1 ? 's' : ''}`;
}

function formatUses(d: Discount): string {
  const limit = d.usage_limit != null ? String(d.usage_limit) : '∞';
  return `${d.usage_count} / ${limit}`;
}

function generateCode(): string {
  const digits = Math.floor(10000 + Math.random() * 90000);
  return `SAVE${digits}`;
}

// ---- Create Discount Sheet ----

interface CreateDiscountSheetProps {
  storeId: string;
  onCreated: (discount: Discount) => void;
  onClose: () => void;
}

function CreateDiscountSheet({ storeId, onCreated, onClose }: CreateDiscountSheetProps) {
  const [title, setTitle] = useState('');
  const [application, setApplication] = useState<'code' | 'automatic'>('code');
  const [code, setCode] = useState('');
  const [type, setType] = useState<'percentage' | 'fixed_amount' | 'free_shipping'>('percentage');
  const [value, setValue] = useState('');
  const [scope, setScope] = useState<'order' | 'products' | 'collections'>('order');
  const [minOrderAmount, setMinOrderAmount] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [perCustomerLimit, setPerCustomerLimit] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaving(true);

    const token = readAccessToken();
    if (!token) return;

    const body: CreateDiscountRequest = {
      title,
      application,
      code: application === 'code' ? code.toUpperCase() : null,
      type,
      value: parseFloat(value) || 0,
      scope,
      min_order_amount: minOrderAmount ? parseFloat(minOrderAmount) : null,
      usage_limit: usageLimit ? parseInt(usageLimit, 10) : null,
      per_customer_limit: perCustomerLimit ? parseInt(perCustomerLimit, 10) : 1,
      starts_at: startsAt ? new Date(startsAt).toISOString() : null,
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      is_active: isActive,
    };

    try {
      const created = await browserSdk(token).createDiscount(storeId, body);
      onCreated(created);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setSaveError(e.errors?.[0]?.message ?? 'Failed to create discount');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="flex-1 bg-black/40" onClick={onClose} />
      {/* Sheet panel */}
      <div className="w-full max-w-xl overflow-y-auto bg-background shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Create Discount</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted-foreground hover:bg-muted"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 px-6 py-6">
          {saveError ? <Alert variant="destructive">{saveError}</Alert> : null}

          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="d-title">Title *</Label>
            <Input
              id="d-title"
              required
              placeholder="e.g. Summer Sale 10%"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* Application */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Application</legend>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="application"
                  value="code"
                  checked={application === 'code'}
                  onChange={() => setApplication('code')}
                />
                Discount code
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="application"
                  value="automatic"
                  checked={application === 'automatic'}
                  onChange={() => setApplication('automatic')}
                />
                Automatic
              </label>
            </div>
          </fieldset>

          {application === 'code' ? (
            <div className="space-y-2">
              <Label htmlFor="d-code">Discount Code *</Label>
              <div className="flex gap-2">
                <Input
                  id="d-code"
                  required={application === 'code'}
                  placeholder="SAVE10"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCode(generateCode())}
                >
                  Generate
                </Button>
              </div>
            </div>
          ) : null}

          {/* Discount Type */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Discount Type</legend>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="dtype"
                  value="percentage"
                  checked={type === 'percentage'}
                  onChange={() => setType('percentage')}
                />
                Percentage off
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="dtype"
                  value="fixed_amount"
                  checked={type === 'fixed_amount'}
                  onChange={() => setType('fixed_amount')}
                />
                Fixed amount off
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="dtype"
                  value="free_shipping"
                  checked={type === 'free_shipping'}
                  onChange={() => setType('free_shipping')}
                />
                Free shipping
              </label>
            </div>
          </fieldset>

          {type !== 'free_shipping' ? (
            <div className="space-y-2">
              <Label htmlFor="d-value">
                Discount Value {type === 'percentage' ? '(%)' : '(₹)'} *
              </Label>
              <div className="relative max-w-[160px]">
                <Input
                  id="d-value"
                  type="number"
                  min="0"
                  step={type === 'percentage' ? '0.01' : '0.01'}
                  required
                  placeholder="0"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  {type === 'percentage' ? '%' : '₹'}
                </span>
              </div>
            </div>
          ) : null}

          {/* Applies To */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Applies To</legend>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="scope"
                  value="order"
                  checked={scope === 'order'}
                  onChange={() => setScope('order')}
                />
                Entire order
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="scope"
                  value="products"
                  checked={scope === 'products'}
                  onChange={() => setScope('products')}
                />
                Specific products
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="scope"
                  value="collections"
                  checked={scope === 'collections'}
                  onChange={() => setScope('collections')}
                />
                Specific collections
              </label>
            </div>
            {scope !== 'order' ? (
              <p className="text-xs text-muted-foreground">
                Save first, then add {scope} on the edit page.
              </p>
            ) : null}
          </fieldset>

          {/* Minimum Requirements */}
          <div className="space-y-2">
            <Label htmlFor="d-min-order">Minimum Order Amount (₹)</Label>
            <Input
              id="d-min-order"
              type="number"
              min="0"
              step="0.01"
              placeholder="0 = no minimum"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              className="max-w-[200px]"
            />
          </div>

          {/* Usage Limits */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="d-usage-limit">Total Uses</Label>
              <Input
                id="d-usage-limit"
                type="number"
                min="1"
                step="1"
                placeholder="Unlimited"
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="d-per-customer">Per Customer</Label>
              <Input
                id="d-per-customer"
                type="number"
                min="1"
                step="1"
                placeholder="1"
                value={perCustomerLimit}
                onChange={(e) => setPerCustomerLimit(e.target.value)}
              />
            </div>
          </div>

          {/* Active Dates */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="d-starts">Start Date</Label>
              <Input
                id="d-starts"
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="d-ends">End Date</Label>
              <Input
                id="d-ends"
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
              />
            </div>
          </div>

          {/* Status toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setIsActive((v) => !v)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-ring ${
                isActive ? 'bg-primary' : 'bg-muted'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  isActive ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <Label className="cursor-pointer" onClick={() => setIsActive((v) => !v)}>
              {isActive ? 'Active' : 'Inactive'}
            </Label>
          </div>

          <div className="flex justify-end gap-3 border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Creating…' : 'Create Discount'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---- Main Page ----

type StatusFilter = 'all' | DiscountStatus;

export default function DiscountsPage() {
  const { id: storeId } = useParams<{ id: string }>();

  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  function loadDiscounts() {
    const token = readAccessToken();
    if (!token) return;
    setLoading(true);
    browserSdk(token)
      .listDiscounts(storeId)
      .then((result) => {
        const list = Array.isArray(result) ? result : (result as { data: Discount[] }).data ?? [];
        setDiscounts(list);
      })
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load discounts');
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadDiscounts();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  async function handleDelete(discount: Discount) {
    if (!window.confirm(`Delete discount "${discount.title}"? This cannot be undone.`)) return;
    const token = readAccessToken();
    if (!token) return;
    setActionError(null);
    setSuccessMsg(null);
    setDeletingId(discount.id);
    try {
      await browserSdk(token).deleteDiscount(storeId, discount.id);
      setDiscounts((prev) => prev.filter((d) => d.id !== discount.id));
      setSuccessMsg(`Discount "${discount.title}" deleted.`);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setActionError(e.errors?.[0]?.message ?? 'Failed to delete discount');
    } finally {
      setDeletingId(null);
    }
  }

  function handleCreated(discount: Discount) {
    setDiscounts((prev) => [discount, ...prev]);
    setShowCreate(false);
    setSuccessMsg(`Discount "${discount.title}" created.`);
  }

  const filtered = discounts.filter((d) => {
    if (statusFilter === 'all') return true;
    return getDiscountStatus(d) === statusFilter;
  });

  const STATUS_TABS: { key: StatusFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'scheduled', label: 'Scheduled' },
    { key: 'expired', label: 'Expired' },
    { key: 'inactive', label: 'Inactive' },
  ];

  return (
    <div className="space-y-6">
      {showCreate ? (
        <CreateDiscountSheet
          storeId={storeId}
          onCreated={handleCreated}
          onClose={() => setShowCreate(false)}
        />
      ) : null}

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Discounts</h1>
        <Button onClick={() => setShowCreate(true)}>
          + Create Discount
        </Button>
      </div>

      {error ? <Alert variant="destructive">{error}</Alert> : null}
      {actionError ? <Alert variant="destructive">{actionError}</Alert> : null}
      {successMsg ? <Alert variant="default">{successMsg}</Alert> : null}

      {/* Status filter tabs */}
      <div className="flex gap-1 border-b">
        {STATUS_TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              statusFilter === key
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border bg-card p-10 text-center">
          <p className="text-muted-foreground">
            {statusFilter !== 'all'
              ? `No ${statusFilter} discounts.`
              : 'No discounts yet. Create your first discount.'}
          </p>
          {statusFilter === 'all' ? (
            <Button className="mt-4" onClick={() => setShowCreate(true)}>
              + Create Discount
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Type &amp; Value</th>
                <th className="px-4 py-3 font-medium">Application</th>
                <th className="px-4 py-3 font-medium">Scope</th>
                <th className="px-4 py-3 font-medium">Uses</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((discount) => {
                const status = getDiscountStatus(discount);
                return (
                  <tr key={discount.id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium">{discount.title}</td>
                    <td className="px-4 py-3">
                      {discount.code ? (
                        <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono">
                          {discount.code}
                        </code>
                      ) : (
                        <span className="inline-block rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">
                          Automatic
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatValue(discount)}</td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 capitalize">
                        {discount.application === 'code' ? 'Code' : 'Auto'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatScope(discount)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatUses(discount)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS_BADGE[status]}`}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/stores/${storeId}/discounts/${discount.id}`}
                          className="inline-flex h-8 items-center justify-center rounded-md border px-3 text-xs font-medium transition-colors hover:bg-muted"
                          title="Edit"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === discount.id}
                          onClick={() => handleDelete(discount)}
                          className="inline-flex h-8 items-center justify-center rounded-md bg-destructive px-3 text-xs font-medium text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:opacity-50"
                          title="Delete"
                        >
                          {deletingId === discount.id ? '…' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
