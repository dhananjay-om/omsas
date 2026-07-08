'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type {
  Discount,
  UpdateDiscountRequest,
  DiscountProduct,
  DiscountCollection,
} from '@omsaas/shared-types';

// ---- Helpers ----

function generateCode(): string {
  const digits = Math.floor(10000 + Math.random() * 90000);
  return `SAVE${digits}`;
}

// ---- Main Edit Form ----

interface DiscountFormProps {
  storeId: string;
  discount: Discount;
  onSaved: (updated: Discount) => void;
}

function DiscountForm({ storeId, discount, onSaved }: DiscountFormProps) {
  const [title, setTitle] = useState(discount.title);
  const [application, setApplication] = useState<'code' | 'automatic'>(
    discount.application as 'code' | 'automatic',
  );
  const [code, setCode] = useState(discount.code ?? '');
  const [type, setType] = useState<'percentage' | 'fixed_amount' | 'free_shipping'>(
    discount.type as 'percentage' | 'fixed_amount' | 'free_shipping',
  );
  const [value, setValue] = useState(String(discount.value));
  const [scope, setScope] = useState<'order' | 'products' | 'collections'>(
    discount.scope as 'order' | 'products' | 'collections',
  );
  const [minOrderAmount, setMinOrderAmount] = useState(
    discount.min_order_amount != null ? String(discount.min_order_amount) : '',
  );
  const [usageLimit, setUsageLimit] = useState(
    discount.usage_limit != null ? String(discount.usage_limit) : '',
  );
  const [perCustomerLimit, setPerCustomerLimit] = useState(String(discount.per_customer_limit));
  const [startsAt, setStartsAt] = useState(
    discount.starts_at ? discount.starts_at.slice(0, 16) : '',
  );
  const [endsAt, setEndsAt] = useState(discount.ends_at ? discount.ends_at.slice(0, 16) : '');
  const [isActive, setIsActive] = useState(discount.is_active);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(false);
    setSaving(true);

    const token = readAccessToken();
    if (!token) return;

    const body: UpdateDiscountRequest = {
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
      const updated = await browserSdk(token).updateDiscount(storeId, discount.id, body);
      onSaved(updated);
      setSaveSuccess(true);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setSaveError(e.errors?.[0]?.message ?? 'Failed to save discount');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {saveSuccess ? <Alert variant="default">Discount saved successfully.</Alert> : null}
      {saveError ? <Alert variant="destructive">{saveError}</Alert> : null}

      {/* Title */}
      <div className="space-y-2">
        <Label htmlFor="d-title">Title *</Label>
        <Input
          id="d-title"
          required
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
              step="0.01"
              required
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

      <div>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save Discount'}
        </Button>
      </div>
    </form>
  );
}

// ---- Products Section ----

interface ProductsSectionProps {
  storeId: string;
  discountId: string;
  initialProducts: DiscountProduct[];
}

function ProductsSection({ storeId, discountId, initialProducts }: ProductsSectionProps) {
  const [products, setProducts] = useState<DiscountProduct[]>(initialProducts);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<{ id: string; title: string; handle: string }>
  >([]);
  const [searching, setSearching] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function handleSearch(q: string) {
    setSearch(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    const token = readAccessToken();
    if (!token) return;
    try {
      const result = await browserSdk(token).listProducts(storeId);
      // listProducts returns { data: Product[]; meta: ... }
      const list = result.data;
      const matched = list.filter((p) => p.title.toLowerCase().includes(q.toLowerCase()));
      setSearchResults(
        matched.slice(0, 10).map((p) => ({
          id: p.id,
          title: p.title,
          handle: p.handle,
        })),
      );
    } catch {
      // silent
    } finally {
      setSearching(false);
    }
  }

  async function handleAdd(product: { id: string; title: string; handle: string }) {
    if (products.some((p) => p.product_id === product.id)) return;
    setAddError(null);
    const token = readAccessToken();
    if (!token) return;
    try {
      await browserSdk(token).addDiscountProducts(storeId, discountId, {
        product_ids: [product.id],
      });
      setProducts((prev) => [
        ...prev,
        { product_id: product.id, product },
      ]);
      setSearch('');
      setSearchResults([]);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setAddError(e.errors?.[0]?.message ?? 'Failed to add product');
    }
  }

  async function handleRemove(productId: string) {
    setRemovingId(productId);
    const token = readAccessToken();
    if (!token) return;
    try {
      await browserSdk(token).removeDiscountProduct(storeId, discountId, productId);
      setProducts((prev) => prev.filter((p) => p.product_id !== productId));
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setAddError(e.errors?.[0]?.message ?? 'Failed to remove product');
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-medium">Products</h2>

      {addError ? <Alert variant="destructive">{addError}</Alert> : null}

      {products.length === 0 ? (
        <p className="text-sm text-muted-foreground">No products linked yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Handle</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.product_id} className="border-b last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{p.product.title}</td>
                  <td className="px-4 py-3 text-muted-foreground">{p.product.handle}</td>
                  <td className="px-4 py-3">
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={removingId === p.product_id}
                      onClick={() => handleRemove(p.product_id)}
                    >
                      {removingId === p.product_id ? 'Removing…' : 'Remove'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="relative max-w-sm">
        <Input
          placeholder="Search products to add…"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
        />
        {searching ? (
          <p className="mt-1 text-xs text-muted-foreground">Searching…</p>
        ) : null}
        {searchResults.length > 0 ? (
          <ul className="absolute z-10 mt-1 w-full rounded-md border bg-background shadow-lg">
            {searchResults.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => handleAdd(p)}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
                >
                  {p.title}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

// ---- Collections Section ----

interface CollectionsSectionProps {
  storeId: string;
  discountId: string;
  initialCollections: DiscountCollection[];
}

function CollectionsSection({
  storeId,
  discountId,
  initialCollections,
}: CollectionsSectionProps) {
  const [collections, setCollections] = useState<DiscountCollection[]>(initialCollections);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<{ id: string; title: string; handle: string }>
  >([]);
  const [searching, setSearching] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function handleSearch(q: string) {
    setSearch(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    const token = readAccessToken();
    if (!token) return;
    try {
      const result = await browserSdk(token).listCollections(storeId);
      const list = Array.isArray(result) ? result : [];
      const matched = list.filter((c: { title: string }) =>
        c.title.toLowerCase().includes(q.toLowerCase()),
      );
      setSearchResults(
        matched.slice(0, 10).map((c: { id: string; title: string; handle: string }) => ({
          id: c.id,
          title: c.title,
          handle: c.handle,
        })),
      );
    } catch {
      // silent
    } finally {
      setSearching(false);
    }
  }

  async function handleAdd(collection: { id: string; title: string; handle: string }) {
    if (collections.some((c) => c.collection_id === collection.id)) return;
    setAddError(null);
    const token = readAccessToken();
    if (!token) return;
    try {
      await browserSdk(token).addDiscountCollections(storeId, discountId, {
        collection_ids: [collection.id],
      });
      setCollections((prev) => [
        ...prev,
        { collection_id: collection.id, collection },
      ]);
      setSearch('');
      setSearchResults([]);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setAddError(e.errors?.[0]?.message ?? 'Failed to add collection');
    }
  }

  async function handleRemove(collectionId: string) {
    setRemovingId(collectionId);
    const token = readAccessToken();
    if (!token) return;
    try {
      await browserSdk(token).removeDiscountCollection(storeId, discountId, collectionId);
      setCollections((prev) => prev.filter((c) => c.collection_id !== collectionId));
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setAddError(e.errors?.[0]?.message ?? 'Failed to remove collection');
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-medium">Collections</h2>

      {addError ? <Alert variant="destructive">{addError}</Alert> : null}

      {collections.length === 0 ? (
        <p className="text-sm text-muted-foreground">No collections linked yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Handle</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {collections.map((c) => (
                <tr key={c.collection_id} className="border-b last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{c.collection.title}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.collection.handle}</td>
                  <td className="px-4 py-3">
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={removingId === c.collection_id}
                      onClick={() => handleRemove(c.collection_id)}
                    >
                      {removingId === c.collection_id ? 'Removing…' : 'Remove'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="relative max-w-sm">
        <Input
          placeholder="Search collections to add…"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
        />
        {searching ? (
          <p className="mt-1 text-xs text-muted-foreground">Searching…</p>
        ) : null}
        {searchResults.length > 0 ? (
          <ul className="absolute z-10 mt-1 w-full rounded-md border bg-background shadow-lg">
            {searchResults.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => handleAdd(c)}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
                >
                  {c.title}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

// ---- Usage Stats Card ----

interface UsageStatsProps {
  discount: Discount;
}

function UsageStatsCard({ discount }: UsageStatsProps) {
  const limit = discount.usage_limit != null ? String(discount.usage_limit) : '∞';
  return (
    <section className="rounded-lg border bg-card p-6 space-y-3">
      <h2 className="text-lg font-medium">Usage Statistics</h2>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Total uses:</span>
        <span className="font-medium">
          {discount.usage_count} / {limit}
        </span>
      </div>
      <div>
        <button
          type="button"
          className="text-sm text-primary hover:underline"
          onClick={() => window.alert('Usage detail view is not yet available.')}
        >
          View usages →
        </button>
      </div>
    </section>
  );
}

// ---- Page ----

export default function DiscountDetailPage() {
  const { id: storeId, discountId } = useParams<{ id: string; discountId: string }>();

  const [discount, setDiscount] = useState<Discount | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;
    browserSdk(token)
      .getDiscount(storeId, discountId)
      .then(setDiscount)
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setLoadError(err.errors?.[0]?.message ?? 'Failed to load discount');
      })
      .finally(() => setLoading(false));
  }, [storeId, discountId]);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  if (loadError) {
    return <Alert variant="destructive">{loadError}</Alert>;
  }

  if (!discount) return null;

  return (
    <div className="space-y-10">
      {/* Header / Breadcrumb */}
      <div className="flex items-center gap-3">
        <Link
          href={`/stores/${storeId}/discounts`}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Discounts
        </Link>
        <h1 className="text-2xl font-semibold">{discount.title}</h1>
      </div>

      {/* Main form */}
      <DiscountForm storeId={storeId} discount={discount} onSaved={setDiscount} />

      {/* Products section */}
      {discount.scope === 'products' ? (
        <div className="border-t pt-8">
          <ProductsSection
            storeId={storeId}
            discountId={discount.id}
            initialProducts={discount.products ?? []}
          />
        </div>
      ) : null}

      {/* Collections section */}
      {discount.scope === 'collections' ? (
        <div className="border-t pt-8">
          <CollectionsSection
            storeId={storeId}
            discountId={discount.id}
            initialCollections={discount.collections ?? []}
          />
        </div>
      ) : null}

      {/* Usage stats */}
      <div className="border-t pt-8">
        <UsageStatsCard discount={discount} />
      </div>
    </div>
  );
}
