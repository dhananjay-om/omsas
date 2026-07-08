'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { Customer, CustomerAddress, CustomerOrderSummary } from '@omsaas/shared-types';

// ---- Helpers ----

const ORDER_STATUS_BADGE: Record<string, string> = {
  pending: 'bg-gray-100 text-gray-700',
  authorized: 'bg-blue-100 text-blue-700',
  paid: 'bg-green-100 text-green-700',
  fulfilled: 'bg-indigo-100 text-indigo-700',
  delivered: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
  refunded: 'bg-orange-100 text-orange-700',
  partially_refunded: 'bg-orange-100 text-orange-700',
  returned: 'bg-yellow-100 text-yellow-700',
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${ORDER_STATUS_BADGE[status] ?? 'bg-gray-100 text-gray-700'}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

// ---- Address Form state ----

interface AddressForm {
  first_name: string;
  last_name: string;
  address1: string;
  address2: string;
  city: string;
  province: string;
  zip: string;
  country_code: string;
  phone: string;
  is_default: boolean;
}

const DEFAULT_ADDRESS_FORM: AddressForm = {
  first_name: '',
  last_name: '',
  address1: '',
  address2: '',
  city: '',
  province: '',
  zip: '',
  country_code: '',
  phone: '',
  is_default: false,
};

// ---- Edit Customer Form ----

interface EditForm {
  first_name: string;
  last_name: string;
  phone: string;
  accepts_marketing: boolean;
  notes: string;
  tags: string;
}

// ---- Main Page ----

export default function CustomerDetailPage() {
  const { id: storeId, customerId } = useParams<{ id: string; customerId: string }>();
  const router = useRouter();

  const [customer, setCustomer] = useState<Customer & { addresses?: CustomerAddress[] } | null>(null);
  const [orders, setOrders] = useState<CustomerOrderSummary[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit state
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<EditForm>({
    first_name: '',
    last_name: '',
    phone: '',
    accepts_marketing: false,
    notes: '',
    tags: '',
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Address form state
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState<AddressForm>(DEFAULT_ADDRESS_FORM);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    setLoading(true);
    setError(null);

    const client = browserSdk(token);
    Promise.all([
      client.getCustomer(storeId, customerId),
      client.listCustomerOrders(storeId, customerId).catch(() => [] as CustomerOrderSummary[]),
    ])
      .then(([cust, ords]) => {
        setCustomer(cust);
        setOrders(ords);
        const custWithAddresses = cust as Customer & { addresses?: CustomerAddress[] };
        setAddresses(custWithAddresses.addresses ?? []);
        setEditForm({
          first_name: cust.first_name ?? '',
          last_name: cust.last_name ?? '',
          phone: cust.phone ?? '',
          accepts_marketing: cust.accepts_marketing,
          notes: (cust as Customer & { notes?: string | null }).notes ?? '',
          tags: Array.isArray(cust.tags) ? cust.tags.join(', ') : '',
        });
      })
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load customer');
      })
      .finally(() => setLoading(false));
  }, [storeId, customerId, router]);

  async function handleEditSave(e: React.FormEvent) {
    e.preventDefault();
    if (!customer) return;
    const token = readAccessToken();
    if (!token) { router.push('/login'); return; }
    setEditLoading(true);
    setEditError(null);
    try {
      const updated = await browserSdk(token).updateCustomer(storeId, customerId, {
        first_name: editForm.first_name.trim() || undefined,
        last_name: editForm.last_name.trim() || undefined,
        phone: editForm.phone.trim() || undefined,
        accepts_marketing: editForm.accepts_marketing,
        notes: editForm.notes.trim() || undefined,
        tags: editForm.tags
          ? editForm.tags.split(',').map((t) => t.trim()).filter(Boolean)
          : [],
      });
      setCustomer(updated as Customer & { addresses?: CustomerAddress[] });
      setShowEdit(false);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setEditError(e.errors?.[0]?.message ?? 'Failed to update customer');
    } finally {
      setEditLoading(false);
    }
  }

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!addressForm.address1.trim() || !addressForm.city.trim() || !addressForm.country_code.trim()) return;
    const token = readAccessToken();
    if (!token) { router.push('/login'); return; }
    setAddressLoading(true);
    setAddressError(null);
    try {
      const newAddress = await browserSdk(token).createAddress(storeId, customerId, {
        first_name: addressForm.first_name.trim() || undefined,
        last_name: addressForm.last_name.trim() || undefined,
        address1: addressForm.address1.trim(),
        address2: addressForm.address2.trim() || undefined,
        city: addressForm.city.trim(),
        province: addressForm.province.trim() || undefined,
        zip: addressForm.zip.trim() || undefined,
        country_code: addressForm.country_code.trim().toUpperCase(),
        phone: addressForm.phone.trim() || undefined,
        is_default: addressForm.is_default,
      });
      setAddresses((prev) =>
        addressForm.is_default
          ? [newAddress, ...prev.map((a) => ({ ...a, is_default: false }))]
          : [...prev, newAddress],
      );
      setAddressForm(DEFAULT_ADDRESS_FORM);
      setShowAddressForm(false);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setAddressError(e.errors?.[0]?.message ?? 'Failed to add address');
    } finally {
      setAddressLoading(false);
    }
  }

  async function handleSetDefaultAddress(addressId: string) {
    const token = readAccessToken();
    if (!token) { router.push('/login'); return; }
    setAddressLoading(true);
    setAddressError(null);
    try {
      const updated = await browserSdk(token).updateAddress(storeId, customerId, addressId, {
        is_default: true,
      });
      setAddresses((prev) =>
        prev.map((a) => ({
          ...a,
          is_default: a.id === updated.id ? true : false,
        })),
      );
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setAddressError(e.errors?.[0]?.message ?? 'Failed to set default address');
    } finally {
      setAddressLoading(false);
    }
  }

  async function handleDeleteAddress(addressId: string) {
    if (!confirm('Delete this address?')) return;
    const token = readAccessToken();
    if (!token) { router.push('/login'); return; }
    setAddressLoading(true);
    setAddressError(null);
    try {
      await browserSdk(token).deleteAddress(storeId, customerId, addressId);
      setAddresses((prev) => prev.filter((a) => a.id !== addressId));
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setAddressError(e.errors?.[0]?.message ?? 'Failed to delete address');
    } finally {
      setAddressLoading(false);
    }
  }

  // ---- Render ----

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  if (error || !customer) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive">{error ?? 'Customer not found'}</Alert>
        <Link href={`/stores/${storeId}/customers`} className="text-sm text-primary hover:underline">
          Back to Customers
        </Link>
      </div>
    );
  }

  const displayName =
    [customer.first_name, customer.last_name].filter(Boolean).join(' ') || customer.email;

  const custWithNotes = customer as Customer & { notes?: string | null };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href={`/stores/${storeId}/customers`}
              className="text-sm text-muted-foreground hover:underline"
            >
              Customers
            </Link>
            <span className="text-muted-foreground">/</span>
            <h1 className="text-2xl font-semibold">{displayName}</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Customer since {new Date(customer.created_at).toLocaleDateString()}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            setShowEdit((v) => !v);
            setEditError(null);
          }}
        >
          {showEdit ? 'Cancel Edit' : 'Edit'}
        </Button>
      </div>

      {/* Edit Form */}
      {showEdit ? (
        <form
          onSubmit={handleEditSave}
          className="rounded-lg border bg-card p-5 space-y-4"
        >
          <p className="text-sm font-medium">Edit Customer</p>
          {editError ? <Alert variant="destructive">{editError}</Alert> : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">First Name</label>
              <input
                type="text"
                value={editForm.first_name}
                onChange={(e) => setEditForm((f) => ({ ...f, first_name: e.target.value }))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Last Name</label>
              <input
                type="text"
                value={editForm.last_name}
                onChange={(e) => setEditForm((f) => ({ ...f, last_name: e.target.value }))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Phone</label>
              <input
                type="tel"
                value={editForm.phone}
                onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Tags (comma-separated)</label>
              <input
                type="text"
                placeholder="vip, wholesale"
                value={editForm.tags}
                onChange={(e) => setEditForm((f) => ({ ...f, tags: e.target.value }))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs text-muted-foreground">Notes</label>
              <textarea
                rows={3}
                value={editForm.notes}
                onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={editForm.accepts_marketing}
              onChange={(e) => setEditForm((f) => ({ ...f, accepts_marketing: e.target.checked }))}
              className="h-4 w-4 rounded border-input"
            />
            Accepts marketing emails
          </label>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={editLoading}>
              {editLoading ? 'Saving…' : 'Save Changes'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => { setShowEdit(false); setEditError(null); }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {/* Stats Row */}
      <div className="grid gap-4 sm:grid-cols-4 text-sm">
        <div className="rounded-lg border bg-card p-4 space-y-1">
          <p className="text-xs text-muted-foreground">Total Orders</p>
          <p className="text-xl font-semibold">{customer.total_orders}</p>
        </div>
        <div className="rounded-lg border bg-card p-4 space-y-1">
          <p className="text-xs text-muted-foreground">Total Spent</p>
          <p className="text-xl font-semibold">
            {parseFloat(customer.total_spent).toFixed(2)}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4 space-y-1">
          <p className="text-xs text-muted-foreground">Marketing Consent</p>
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
              customer.accepts_marketing
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-700'
            }`}
          >
            {customer.accepts_marketing ? 'Opted in' : 'Opted out'}
          </span>
        </div>
        <div className="rounded-lg border bg-card p-4 space-y-1">
          <p className="text-xs text-muted-foreground">Customer Since</p>
          <p className="font-medium">{new Date(customer.created_at).toLocaleDateString()}</p>
        </div>
      </div>

      {/* Contact Info */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Contact Information</h2>
        <div className="rounded-lg border bg-card p-4 space-y-2 text-sm">
          <p>
            <span className="text-muted-foreground">Email: </span>
            <a href={`mailto:${customer.email}`} className="text-primary hover:underline">
              {customer.email}
            </a>
          </p>
          {customer.phone ? (
            <p>
              <span className="text-muted-foreground">Phone: </span>
              {customer.phone}
            </p>
          ) : null}
          <p>
            <span className="text-muted-foreground">Marketing: </span>
            <span
              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                customer.accepts_marketing
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-700'
              }`}
            >
              {customer.accepts_marketing ? 'Opted in' : 'Opted out'}
            </span>
          </p>
          {Array.isArray(customer.tags) && customer.tags.length > 0 ? (
            <p>
              <span className="text-muted-foreground">Tags: </span>
              {customer.tags.join(', ')}
            </p>
          ) : null}
          {custWithNotes.notes ? (
            <p>
              <span className="text-muted-foreground">Notes: </span>
              {custWithNotes.notes}
            </p>
          ) : null}
        </div>
      </section>

      {/* Addresses */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Addresses</h2>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setShowAddressForm((v) => !v);
              setAddressError(null);
            }}
          >
            {showAddressForm ? 'Cancel' : 'Add Address'}
          </Button>
        </div>

        {addressError ? <Alert variant="destructive">{addressError}</Alert> : null}

        {/* Add Address Form */}
        {showAddressForm ? (
          <form
            onSubmit={handleAddAddress}
            className="rounded-lg border bg-card p-4 space-y-4"
          >
            <p className="text-sm font-medium">New Address</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">First Name</label>
                <input
                  type="text"
                  value={addressForm.first_name}
                  onChange={(e) => setAddressForm((f) => ({ ...f, first_name: e.target.value }))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Last Name</label>
                <input
                  type="text"
                  value={addressForm.last_name}
                  onChange={(e) => setAddressForm((f) => ({ ...f, last_name: e.target.value }))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs text-muted-foreground">
                  Address Line 1 <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={addressForm.address1}
                  onChange={(e) => setAddressForm((f) => ({ ...f, address1: e.target.value }))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs text-muted-foreground">Address Line 2</label>
                <input
                  type="text"
                  value={addressForm.address2}
                  onChange={(e) => setAddressForm((f) => ({ ...f, address2: e.target.value }))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">
                  City <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={addressForm.city}
                  onChange={(e) => setAddressForm((f) => ({ ...f, city: e.target.value }))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Province / State</label>
                <input
                  type="text"
                  value={addressForm.province}
                  onChange={(e) => setAddressForm((f) => ({ ...f, province: e.target.value }))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">ZIP / Postal Code</label>
                <input
                  type="text"
                  value={addressForm.zip}
                  onChange={(e) => setAddressForm((f) => ({ ...f, zip: e.target.value }))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">
                  Country Code (2-letter) <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={2}
                  placeholder="US"
                  value={addressForm.country_code}
                  onChange={(e) => setAddressForm((f) => ({ ...f, country_code: e.target.value.toUpperCase() }))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm uppercase focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Phone</label>
                <input
                  type="tel"
                  value={addressForm.phone}
                  onChange={(e) => setAddressForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={addressForm.is_default}
                onChange={(e) => setAddressForm((f) => ({ ...f, is_default: e.target.checked }))}
                className="h-4 w-4 rounded border-input"
              />
              Set as default address
            </label>
            <div className="flex gap-2">
              <Button
                type="submit"
                size="sm"
                disabled={
                  addressLoading ||
                  !addressForm.address1.trim() ||
                  !addressForm.city.trim() ||
                  addressForm.country_code.length !== 2
                }
              >
                {addressLoading ? 'Adding…' : 'Add Address'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowAddressForm(false);
                  setAddressForm(DEFAULT_ADDRESS_FORM);
                  setAddressError(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : null}

        {addresses.length === 0 ? (
          <p className="text-sm text-muted-foreground">No addresses saved.</p>
        ) : (
          <div className="space-y-3">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="rounded-lg border bg-card p-4 text-sm flex items-start justify-between gap-4"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">
                      {[addr.first_name, addr.last_name].filter(Boolean).join(' ') ||
                        addr.address1}
                    </p>
                    {addr.is_default ? (
                      <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700">
                        Default
                      </span>
                    ) : null}
                  </div>
                  <p className="text-muted-foreground">
                    {[addr.address1, addr.city, addr.country_code]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                  {addr.phone ? (
                    <p className="text-muted-foreground">{addr.phone}</p>
                  ) : null}
                </div>
                <div className="flex gap-2 shrink-0">
                  {!addr.is_default ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={addressLoading}
                      onClick={() => handleSetDefaultAddress(addr.id)}
                    >
                      Set Default
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={addressLoading}
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Order History */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Order History</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-muted-foreground">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="px-4 py-3 font-medium">Order #</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Items</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium">
                      <Link
                        href={`/stores/${storeId}/orders/${order.id}`}
                        className="text-primary hover:underline"
                      >
                        #{order.order_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(order.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3">
                      {order.currency} {parseFloat(order.total).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {order.line_item_count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
