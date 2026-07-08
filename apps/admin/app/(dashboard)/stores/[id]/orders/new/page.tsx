'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';

interface LineItemDraft {
  key: number;
  title: string;
  price: string;
  quantity: string;
}

export default function NewOrderPage() {
  const { id: storeId } = useParams<{ id: string }>();
  const router = useRouter();

  // Form state
  const [email, setEmail] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [shippingAmount, setShippingAmount] = useState('0');
  const [taxAmount, setTaxAmount] = useState('0');
  const [notes, setNotes] = useState('');

  // Line items
  const [lineItems, setLineItems] = useState<LineItemDraft[]>([]);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftPrice, setDraftPrice] = useState('');
  const [draftQty, setDraftQty] = useState('1');
  const [draftKey, setDraftKey] = useState(0);
  const [draftError, setDraftError] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  function addLineItem() {
    setDraftError(null);
    if (!draftTitle.trim()) {
      setDraftError('Product title is required.');
      return;
    }
    const price = parseFloat(draftPrice);
    if (isNaN(price) || price < 0) {
      setDraftError('Price must be a non-negative number.');
      return;
    }
    const qty = parseInt(draftQty, 10);
    if (isNaN(qty) || qty < 1) {
      setDraftError('Quantity must be at least 1.');
      return;
    }
    setLineItems((prev) => [
      ...prev,
      { key: draftKey, title: draftTitle.trim(), price: draftPrice, quantity: draftQty },
    ]);
    setDraftKey((k) => k + 1);
    setDraftTitle('');
    setDraftPrice('');
    setDraftQty('1');
  }

  function removeLineItem(key: number) {
    setLineItems((prev) => prev.filter((item) => item.key !== key));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (lineItems.length === 0) {
      setError('Add at least one line item before creating the order.');
      return;
    }

    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }

    setLoading(true);
    try {
      const client = browserSdk(token);
      await client.createOrder(storeId, {
        email,
        currency: currency.toUpperCase(),
        line_items: lineItems.map((item) => ({
          title: item.title,
          quantity: parseInt(item.quantity, 10),
          price: parseFloat(item.price),
        })),
        shipping_amount: parseFloat(shippingAmount) || 0,
        tax_amount: parseFloat(taxAmount) || 0,
        notes: notes.trim() || undefined,
      });
      router.push(`/stores/${storeId}/orders`);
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
        setError(errors[0]?.message ?? 'Failed to create order');
      }
    } finally {
      setLoading(false);
    }
  }

  const subtotal = lineItems.reduce(
    (sum, item) => sum + parseFloat(item.price || '0') * parseInt(item.quantity || '1', 10),
    0,
  );
  const orderTotal =
    subtotal + (parseFloat(shippingAmount) || 0) + (parseFloat(taxAmount) || 0);

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New Order</h1>
        <p className="mt-1 text-sm text-muted-foreground">Create a manual order for this store.</p>
      </div>

      {error ? <Alert variant="destructive">{error}</Alert> : null}

      <form onSubmit={onSubmit} className="space-y-6">
        {/* Customer */}
        <div className="rounded-lg border p-4 space-y-4">
          <h2 className="text-sm font-semibold">Customer</h2>
          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              required
              placeholder="customer@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {fieldErrors.email ? (
              <p className="text-xs text-destructive">{fieldErrors.email}</p>
            ) : null}
          </div>
        </div>

        {/* Currency */}
        <div className="rounded-lg border p-4 space-y-4">
          <h2 className="text-sm font-semibold">Currency</h2>
          <div className="space-y-2">
            <Label htmlFor="currency">Currency Code</Label>
            <Input
              id="currency"
              type="text"
              maxLength={3}
              placeholder="USD"
              value={currency}
              onChange={(e) => setCurrency(e.target.value.toUpperCase())}
              className="max-w-xs"
            />
            <p className="text-xs text-muted-foreground">3-character ISO currency code (e.g. USD, EUR).</p>
            {fieldErrors.currency ? (
              <p className="text-xs text-destructive">{fieldErrors.currency}</p>
            ) : null}
          </div>
        </div>

        {/* Line Items */}
        <div className="rounded-lg border p-4 space-y-4">
          <h2 className="text-sm font-semibold">Line Items</h2>

          {lineItems.length > 0 ? (
            <div className="overflow-x-auto rounded border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-left">
                    <th className="px-3 py-2 font-medium">Product</th>
                    <th className="px-3 py-2 font-medium">Price</th>
                    <th className="px-3 py-2 font-medium">Qty</th>
                    <th className="px-3 py-2 font-medium">Line Total</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {lineItems.map((item) => (
                    <tr key={item.key} className="border-b last:border-0">
                      <td className="px-3 py-2">{item.title}</td>
                      <td className="px-3 py-2">{parseFloat(item.price).toFixed(2)}</td>
                      <td className="px-3 py-2">{item.quantity}</td>
                      <td className="px-3 py-2">
                        {(parseFloat(item.price) * parseInt(item.quantity, 10)).toFixed(2)}
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => removeLineItem(item.key)}
                          className="text-xs text-destructive hover:underline"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {/* Add item row */}
          <div className="space-y-3">
            {draftError ? <p className="text-xs text-destructive">{draftError}</p> : null}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="draftTitle">Product Title</Label>
                <Input
                  id="draftTitle"
                  type="text"
                  placeholder="e.g. Classic T-Shirt"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="draftPrice">Price</Label>
                <Input
                  id="draftPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={draftPrice}
                  onChange={(e) => setDraftPrice(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="draftQty">Quantity</Label>
                <Input
                  id="draftQty"
                  type="number"
                  min="1"
                  step="1"
                  value={draftQty}
                  onChange={(e) => setDraftQty(e.target.value)}
                />
              </div>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addLineItem}>
              Add Item
            </Button>
          </div>
        </div>

        {/* Charges */}
        <div className="rounded-lg border p-4 space-y-4">
          <h2 className="text-sm font-semibold">Charges</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="shipping">Shipping Amount</Label>
              <Input
                id="shipping"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={shippingAmount}
                onChange={(e) => setShippingAmount(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tax">Tax Amount</Label>
              <Input
                id="tax"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={taxAmount}
                onChange={(e) => setTaxAmount(e.target.value)}
              />
            </div>
          </div>
          <div className="border-t pt-3 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Shipping</span>
              <span>{(parseFloat(shippingAmount) || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Tax</span>
              <span>{(parseFloat(taxAmount) || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-semibold mt-1">
              <span>Total ({currency.toUpperCase()})</span>
              <span>{orderTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-2">
          <Label htmlFor="notes">Notes (optional)</Label>
          <textarea
            id="notes"
            rows={3}
            placeholder="Internal notes about this order…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={loading}>
            {loading ? 'Creating…' : 'Create Order'}
          </Button>
          <Link
            href={`/stores/${storeId}/orders`}
            className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
