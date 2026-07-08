'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { Calculator, Percent, Star, StarOff, Trash2 } from 'lucide-react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { readAccessToken } from '@/lib/sdk';

// ---- Types ----

interface TaxConfig {
  id: string;
  gstin: string | null;
  legal_name: string | null;
  origin_state_code: string;
  is_composition: boolean;
  composition_rate: number | null;
  prices_include_tax: boolean;
  show_tax_on_storefront: boolean;
}

interface TaxRate {
  id: string;
  name: string;
  hsn_code: string;
  rate: number;
  is_default: boolean;
}

interface IndianState {
  code: string;
  name: string;
  gstin_prefix: string;
}

interface TaxPreview {
  tax_type: 'IGST' | 'CGST_SGST';
  cgst_total: number;
  sgst_total: number;
  igst_total: number;
  tax_total: number;
}

// ---- Constants ----

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const GST_RATE_OPTIONS = [0, 5, 12, 18, 28] as const;

// ---- API helper ----

async function taxFetch<T>(
  method: string,
  url: string,
  token: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const json = (await res.json()) as { data?: T; errors?: Array<{ message: string }> };
  if (!res.ok) {
    const msg = json.errors?.[0]?.message ?? `Request failed: ${res.status}`;
    throw new Error(msg);
  }
  return json.data as T;
}

// ---- Main Page ----

export default function TaxSettingsPage() {
  const { id: storeId } = useParams<{ id: string }>();

  // Data
  const [taxConfig, setTaxConfig] = useState<TaxConfig | null>(null);
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [indianStates, setIndianStates] = useState<IndianState[]>([]);

  // Load state
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Form: GST Registration
  const [gstin, setGstin] = useState('');
  const [legalName, setLegalName] = useState('');
  const [originStateCode, setOriginStateCode] = useState('');

  // Form: Preferences
  const [pricesIncludeTax, setPricesIncludeTax] = useState(false);
  const [showTaxOnStorefront, setShowTaxOnStorefront] = useState(false);
  const [isComposition, setIsComposition] = useState(false);
  const [compositionRate, setCompositionRate] = useState('');

  // Save state
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Add rate form
  const [showAddRate, setShowAddRate] = useState(false);
  const [newRateName, setNewRateName] = useState('');
  const [newRateHsn, setNewRateHsn] = useState('');
  const [newRateRate, setNewRateRate] = useState<number>(18);
  const [newRateIsDefault, setNewRateIsDefault] = useState(false);
  const [addingRate, setAddingRate] = useState(false);
  const [addRateError, setAddRateError] = useState<string | null>(null);
  const [deletingRateId, setDeletingRateId] = useState<string | null>(null);

  // Calculator
  const [calcState, setCalcState] = useState('');
  const [calcAmount, setCalcAmount] = useState('1000');
  const [calcRateId, setCalcRateId] = useState('');
  const [calcPreview, setCalcPreview] = useState<TaxPreview | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---- Load data ----
  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;

    const base = `${API_BASE}/api/v1/stores/${storeId}/tax`;

    Promise.all([
      taxFetch<TaxConfig | null>('GET', `${base}/config`, token),
      taxFetch<TaxRate[]>('GET', `${base}/rates`, token),
      taxFetch<IndianState[]>('GET', `${API_BASE}/api/v1/tax/states`, token),
    ])
      .then(([config, rates, states]) => {
        setIndianStates(states ?? []);
        setTaxRates(rates ?? []);
        if (config) {
          setTaxConfig(config);
          setGstin(config.gstin ?? '');
          setLegalName(config.legal_name ?? '');
          setOriginStateCode(config.origin_state_code ?? '');
          setPricesIncludeTax(config.prices_include_tax);
          setShowTaxOnStorefront(config.show_tax_on_storefront);
          setIsComposition(config.is_composition);
          setCompositionRate(
            config.composition_rate !== null ? String(config.composition_rate) : '',
          );
        }
      })
      .catch((err: Error) => {
        setLoadError(err.message ?? 'Failed to load tax settings');
      })
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  // ---- Calculator debounce ----
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(() => {
      const token = readAccessToken();
      if (!token || !calcState || !calcAmount || !calcRateId) {
        setCalcPreview(null);
        return;
      }
      const amount = parseFloat(calcAmount);
      if (isNaN(amount) || amount <= 0) {
        setCalcPreview(null);
        return;
      }
      const rate = taxRates.find((r) => r.id === calcRateId);
      if (!rate) {
        setCalcPreview(null);
        return;
      }

      setCalcLoading(true);
      taxFetch<TaxPreview>(
        'POST',
        `${API_BASE}/api/v1/stores/${storeId}/tax/preview`,
        token,
        { state_code: calcState, amount, rate: rate.rate },
      )
        .then(setCalcPreview)
        .catch(() => setCalcPreview(null))
        .finally(() => setCalcLoading(false));
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calcState, calcAmount, calcRateId, storeId, taxRates]);

  // ---- GSTIN auto-fill ----
  function handleGstinChange(value: string) {
    const upper = value.toUpperCase();
    setGstin(upper);
    if (upper.length >= 2) {
      const prefix = upper.slice(0, 2);
      const match = indianStates.find((s) => s.gstin_prefix === prefix);
      if (match) setOriginStateCode(match.code);
    }
  }

  // ---- Save config ----
  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(false);

    const token = readAccessToken();
    if (!token) return;

    setSaving(true);
    try {
      const updated = await taxFetch<TaxConfig>(
        'PUT',
        `${API_BASE}/api/v1/stores/${storeId}/tax/config`,
        token,
        {
          gstin: gstin || null,
          legal_name: legalName || null,
          origin_state_code: originStateCode,
          prices_include_tax: pricesIncludeTax,
          show_tax_on_storefront: showTaxOnStorefront,
          is_composition: isComposition,
          composition_rate:
            isComposition && compositionRate ? parseFloat(compositionRate) : null,
        },
      );
      setTaxConfig(updated);
      setSaveSuccess(true);
    } catch (err) {
      setSaveError((err as Error).message ?? 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  // ---- Add rate ----
  async function handleAddRate(e: React.FormEvent) {
    e.preventDefault();
    setAddRateError(null);

    const token = readAccessToken();
    if (!token) return;

    setAddingRate(true);
    try {
      const rate = await taxFetch<TaxRate>(
        'POST',
        `${API_BASE}/api/v1/stores/${storeId}/tax/rates`,
        token,
        { name: newRateName, hsn_code: newRateHsn, rate: newRateRate, is_default: newRateIsDefault },
      );
      setTaxRates((prev) => {
        const base = newRateIsDefault ? prev.map((r) => ({ ...r, is_default: false })) : prev;
        return [...base, rate];
      });
      setShowAddRate(false);
      setNewRateName('');
      setNewRateHsn('');
      setNewRateRate(18);
      setNewRateIsDefault(false);
    } catch (err) {
      setAddRateError((err as Error).message ?? 'Failed to add rate');
    } finally {
      setAddingRate(false);
    }
  }

  // ---- Set default rate ----
  async function handleSetDefault(rateId: string) {
    const token = readAccessToken();
    if (!token) return;
    try {
      const updated = await taxFetch<TaxRate>(
        'PATCH',
        `${API_BASE}/api/v1/stores/${storeId}/tax/rates/${rateId}`,
        token,
        { is_default: true },
      );
      setTaxRates((prev) =>
        prev.map((r) => (r.id === rateId ? updated : { ...r, is_default: false })),
      );
    } catch {
      // silent
    }
  }

  // ---- Delete rate ----
  async function handleDeleteRate(rateId: string) {
    if (!window.confirm('Delete this tax rate? This cannot be undone.')) return;
    const token = readAccessToken();
    if (!token) return;
    setDeletingRateId(rateId);
    try {
      await taxFetch<void>(
        'DELETE',
        `${API_BASE}/api/v1/stores/${storeId}/tax/rates/${rateId}`,
        token,
      );
      setTaxRates((prev) => prev.filter((r) => r.id !== rateId));
    } catch {
      // silent
    } finally {
      setDeletingRateId(null);
    }
  }

  // ---- Render ----

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  if (loadError) {
    return <Alert variant="destructive">{loadError}</Alert>;
  }

  const selectedCalcRate = taxRates.find((r) => r.id === calcRateId);
  const halfRate = (selectedCalcRate?.rate ?? 0) / 2;

  return (
    <form onSubmit={handleSave} className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Tax Settings</h1>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </div>

      {saveSuccess ? <Alert>Tax settings saved successfully.</Alert> : null}
      {saveError ? <Alert variant="destructive">{saveError}</Alert> : null}

      {/* ── Section 1: GST Registration ── */}
      <div className="rounded-lg border bg-card p-6 space-y-5">
        <h2 className="text-base font-semibold">GST Registration</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="gstin">GSTIN</Label>
            <Input
              id="gstin"
              value={gstin}
              onChange={(e) => handleGstinChange(e.target.value)}
              maxLength={15}
              placeholder="22AAAAA0000A1Z5"
              className={gstin && !GSTIN_RE.test(gstin) ? 'border-destructive' : ''}
            />
            <p className="text-xs text-muted-foreground">Format: 22AAAAA0000A1Z5</p>
            {gstin && !GSTIN_RE.test(gstin) ? (
              <p className="text-xs text-destructive">Invalid GSTIN format</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="legal-name">Legal Name</Label>
            <Input
              id="legal-name"
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="Registered business name"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="origin-state">Origin State</Label>
          <select
            id="origin-state"
            value={originStateCode}
            onChange={(e) => setOriginStateCode(e.target.value)}
            className="w-full max-w-sm rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">Select state…</option>
            {indianStates.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Section 2: Tax Preferences ── */}
      <div className="rounded-lg border bg-card p-6 space-y-4">
        <h2 className="text-base font-semibold">Tax Preferences</h2>

        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={pricesIncludeTax}
            onChange={(e) => setPricesIncludeTax(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-input"
          />
          <div>
            <p className="text-sm font-medium">Prices include GST</p>
            <p className="text-xs text-muted-foreground">
              Product prices already include GST. Tax is extracted, not added on top.
            </p>
          </div>
        </label>

        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={showTaxOnStorefront}
            onChange={(e) => setShowTaxOnStorefront(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-input"
          />
          <div>
            <p className="text-sm font-medium">Show tax breakdown on storefront checkout</p>
            <p className="text-xs text-muted-foreground">
              Customers see CGST/SGST/IGST breakdown on the checkout page.
            </p>
          </div>
        </label>

        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={isComposition}
            onChange={(e) => setIsComposition(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-input"
          />
          <div>
            <p className="text-sm font-medium">Composition Scheme</p>
            <p className="text-xs text-muted-foreground">
              If you are registered under GST Composition Scheme, no GST is collected from buyers.
            </p>
          </div>
        </label>

        {isComposition ? (
          <div className="ml-7 space-y-2">
            <Label htmlFor="comp-rate">Composition Rate (%)</Label>
            <div className="flex items-center gap-2">
              <Input
                id="comp-rate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                placeholder="1"
                value={compositionRate}
                onChange={(e) => setCompositionRate(e.target.value)}
                className="w-28"
              />
              <span className="text-sm text-muted-foreground">%</span>
            </div>
          </div>
        ) : null}
      </div>

      {/* ── Section 3: Tax Rates ── */}
      <div className="rounded-lg border bg-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Tax Rates (HSN Codes)</h2>
          {!showAddRate ? (
            <Button type="button" size="sm" onClick={() => setShowAddRate(true)}>
              Add Rate
            </Button>
          ) : null}
        </div>

        {/* Quick-add preset buttons */}
        <div className="flex flex-wrap gap-2">
          {([5, 12, 18, 28] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setShowAddRate(true);
                setNewRateRate(r);
              }}
              className="inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted"
            >
              <Percent className="h-3 w-3" />
              {r}% GST
            </button>
          ))}
        </div>

        {/* Rates table */}
        {taxRates.length === 0 ? (
          <div className="rounded-lg border bg-muted/20 p-8 text-center">
            <p className="text-sm text-muted-foreground">
              No tax rates yet. Add a rate to apply GST to products.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">HSN Code</th>
                  <th className="px-4 py-3 font-medium">GST Rate</th>
                  <th className="px-4 py-3 font-medium">Default</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {taxRates.map((rate) => (
                  <tr key={rate.id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium">{rate.name}</td>
                    <td className="px-4 py-3">
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono">
                        {rate.hsn_code}
                      </code>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                        {rate.rate}%
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleSetDefault(rate.id)}
                        title={rate.is_default ? 'Default rate' : 'Set as default'}
                        className="transition-colors"
                      >
                        {rate.is_default ? (
                          <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                        ) : (
                          <StarOff className="h-4 w-4 text-muted-foreground hover:text-amber-400" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={deletingRateId === rate.id}
                        onClick={() => handleDeleteRate(rate.id)}
                        title="Delete rate"
                        className="text-muted-foreground transition-colors hover:text-destructive disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Add Rate inline form */}
        {showAddRate ? (
          <div className="rounded-lg border bg-muted/20 p-4 space-y-4">
            <h3 className="text-sm font-medium">New Tax Rate</h3>
            {addRateError ? <Alert variant="destructive">{addRateError}</Alert> : null}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="new-rate-name">Name *</Label>
                <Input
                  id="new-rate-name"
                  required
                  placeholder="e.g. Standard GST"
                  value={newRateName}
                  onChange={(e) => setNewRateName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-rate-hsn">HSN Code *</Label>
                <Input
                  id="new-rate-hsn"
                  required
                  placeholder="e.g. 8471"
                  value={newRateHsn}
                  onChange={(e) => setNewRateHsn(e.target.value)}
                  minLength={4}
                  maxLength={8}
                  pattern="[0-9]{4,8}"
                />
                <p className="text-xs text-muted-foreground">4–8 digits</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-rate-rate">GST Rate *</Label>
                <select
                  id="new-rate-rate"
                  value={newRateRate}
                  onChange={(e) => setNewRateRate(parseInt(e.target.value, 10))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  {GST_RATE_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}%
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={newRateIsDefault}
                onChange={(e) => setNewRateIsDefault(e.target.checked)}
                className="h-4 w-4 rounded border-input"
              />
              Set as default rate
            </label>

            <div className="flex gap-2">
              <Button type="button" size="sm" disabled={addingRate} onClick={handleAddRate}>
                {addingRate ? 'Saving…' : 'Save Rate'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowAddRate(false);
                  setNewRateName('');
                  setNewRateHsn('');
                  setNewRateRate(18);
                  setNewRateIsDefault(false);
                  setAddRateError(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      {/* ── Section 4: Live Tax Calculator ── */}
      <div className="rounded-lg border bg-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-base font-semibold">Live Tax Calculator</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="calc-state">Test State</Label>
            <select
              id="calc-state"
              value={calcState}
              onChange={(e) => setCalcState(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="">Select state…</option>
              {indianStates.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="calc-amount">Amount</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                ₹
              </span>
              <Input
                id="calc-amount"
                type="number"
                min="0"
                step="0.01"
                value={calcAmount}
                onChange={(e) => setCalcAmount(e.target.value)}
                className="pl-7"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="calc-rate-id">Tax Rate</Label>
            <select
              id="calc-rate-id"
              value={calcRateId}
              onChange={(e) => setCalcRateId(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="">Select rate…</option>
              {taxRates.map((r) => (
                <option key={r.id} value={r.id}>
                  GST {r.rate}% — {r.name} (HSN {r.hsn_code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {calcLoading ? (
          <p className="text-xs text-muted-foreground">Calculating…</p>
        ) : calcPreview ? (
          <div className="rounded-lg border bg-muted/20 p-4 space-y-2 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Tax Type</span>
              <span className="font-medium text-foreground">
                {calcPreview.tax_type === 'IGST'
                  ? 'IGST (inter-state)'
                  : 'CGST + SGST (intra-state)'}
              </span>
            </div>
            {calcPreview.tax_type === 'CGST_SGST' ? (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">CGST ({halfRate}%)</span>
                  <span>₹{calcPreview.cgst_total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">SGST ({halfRate}%)</span>
                  <span>₹{calcPreview.sgst_total.toFixed(2)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  IGST ({selectedCalcRate?.rate ?? 0}%)
                </span>
                <span>₹{calcPreview.igst_total.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-2 font-semibold">
              <span>Total (incl. tax)</span>
              <span>₹{(parseFloat(calcAmount || '0') + calcPreview.tax_total).toFixed(2)}</span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Select a state, enter an amount, and choose a tax rate to preview GST.
          </p>
        )}
      </div>

    </form>
  );
}
