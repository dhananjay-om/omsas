'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { Customer } from '@omsaas/shared-types';

const LIMIT = 25;

interface CreateForm {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  accepts_marketing: boolean;
}

const DEFAULT_FORM: CreateForm = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  accepts_marketing: false,
};

export default function CustomersPage() {
  const { id: storeId } = useParams<{ id: string }>();
  const router = useRouter();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [inputSearch, setInputSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [form, setForm] = useState<CreateForm>(DEFAULT_FORM);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  function loadCustomers(token: string) {
    setLoading(true);
    setError(null);
    browserSdk(token)
      .listCustomers(storeId, {
        search: appliedSearch || undefined,
        page,
        limit: LIMIT,
      })
      .then((result) => {
        setCustomers(result.data);
        setTotal(result.meta.total);
      })
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load customers');
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    loadCustomers(token);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, appliedSearch, page, router]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAppliedSearch(inputSearch);
    setPage(1);
  }

  function handleFormChange(field: keyof CreateForm, value: string | boolean) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.email.trim()) return;
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    setCreateLoading(true);
    setCreateError(null);
    try {
      await browserSdk(token).createCustomer(storeId, {
        email: form.email.trim(),
        first_name: form.first_name.trim() || undefined,
        last_name: form.last_name.trim() || undefined,
        phone: form.phone.trim() || undefined,
        accepts_marketing: form.accepts_marketing,
      });
      setForm(DEFAULT_FORM);
      setShowCreateForm(false);
      // Refresh list
      loadCustomers(token);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setCreateError(e.errors?.[0]?.message ?? 'Failed to create customer');
    } finally {
      setCreateLoading(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));
  const showPagination = total > LIMIT;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Customers</h1>
        <Button
          onClick={() => {
            setShowCreateForm((v) => !v);
            setCreateError(null);
          }}
        >
          {showCreateForm ? 'Cancel' : 'New Customer'}
        </Button>
      </div>

      {error ? <Alert variant="destructive">{error}</Alert> : null}

      {/* Create Customer Form */}
      {showCreateForm ? (
        <form
          onSubmit={handleCreate}
          className="rounded-lg border bg-card p-5 space-y-4"
        >
          <p className="text-sm font-medium">New Customer</p>
          {createError ? <Alert variant="destructive">{createError}</Alert> : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">First Name</label>
              <input
                type="text"
                placeholder="Jane"
                value={form.first_name}
                onChange={(e) => handleFormChange('first_name', e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Last Name</label>
              <input
                type="text"
                placeholder="Doe"
                value={form.last_name}
                onChange={(e) => handleFormChange('last_name', e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">
                Email <span className="text-destructive">*</span>
              </label>
              <input
                type="email"
                required
                placeholder="jane@example.com"
                value={form.email}
                onChange={(e) => handleFormChange('email', e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Phone (optional)</label>
              <input
                type="tel"
                placeholder="+1 555 000 0000"
                value={form.phone}
                onChange={(e) => handleFormChange('phone', e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.accepts_marketing}
              onChange={(e) => handleFormChange('accepts_marketing', e.target.checked)}
              className="h-4 w-4 rounded border-input"
            />
            Opted in to marketing emails
          </label>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={createLoading || !form.email.trim()}>
              {createLoading ? 'Creating…' : 'Create Customer'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setShowCreateForm(false);
                setForm(DEFAULT_FORM);
                setCreateError(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {/* Search */}
      <form onSubmit={handleSearchSubmit} className="flex gap-2">
        <Input
          ref={searchInputRef}
          placeholder="Search by email or name…"
          value={inputSearch}
          onChange={(e) => setInputSearch(e.target.value)}
          className="max-w-xs"
        />
        <Button type="submit" variant="outline" size="sm">
          Search
        </Button>
        {appliedSearch ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setInputSearch('');
              setAppliedSearch('');
              setPage(1);
            }}
          >
            Clear
          </Button>
        ) : null}
      </form>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : customers.length === 0 ? (
        <div className="rounded-lg border bg-card p-10 text-center">
          <p className="text-muted-foreground">
            {appliedSearch ? 'No customers match your search.' : 'No customers yet.'}
          </p>
          {!appliedSearch ? (
            <Button
              className="mt-4"
              onClick={() => setShowCreateForm(true)}
            >
              Add First Customer
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Orders</th>
                  <th className="px-4 py-3 font-medium">Total Spent</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => {
                  const name = [customer.first_name, customer.last_name]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <tr key={customer.id} className="border-b last:border-0 hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">
                        {name || <span className="italic text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{customer.email}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {customer.phone || '—'}
                      </td>
                      <td className="px-4 py-3">{customer.total_orders}</td>
                      <td className="px-4 py-3">
                        {parseFloat(customer.total_spent).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(customer.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/stores/${storeId}/customers/${customer.id}`}
                          className="text-sm text-primary hover:underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {showPagination ? (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Showing {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} of {total}{' '}
                customers
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
