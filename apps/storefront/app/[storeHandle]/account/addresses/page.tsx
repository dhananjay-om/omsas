'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { storefrontApi, type CustomerAddress } from '@/lib/api';

type NewAddressForm = {
  first_name: string;
  last_name: string;
  address1: string;
  address2: string;
  city: string;
  province: string;
  zip: string;
  country_code: string;
  phone: string;
};

const EMPTY_FORM: NewAddressForm = {
  first_name: '',
  last_name: '',
  address1: '',
  address2: '',
  city: '',
  province: '',
  zip: '',
  country_code: 'IN',
  phone: '',
};

function Field({
  label,
  value,
  onChange,
  required,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
        {label}
        {required && <span className="ml-0.5" style={{ color: 'var(--color-accent)' }}>*</span>}
      </label>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-10 rounded-md border px-3 text-sm outline-none focus:ring-2 focus:ring-offset-1"
        style={{
          borderColor: 'var(--color-muted)',
          color: 'var(--color-text)',
          backgroundColor: 'transparent',
        }}
      />
    </div>
  );
}

export default function AddressesPage() {
  const params = useParams<{ storeHandle: string }>();
  const storeHandle = params.storeHandle;
  const router = useRouter();

  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState<NewAddressForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function getToken(): string | null {
    return localStorage.getItem(`customer_access_token_${storeHandle}`);
  }

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace(`/${storeHandle}/account/login`);
      return;
    }

    storefrontApi
      .getCustomerAddresses(storeHandle, token)
      .then((data) => setAddresses(data))
      .catch((err) => {
        if (err instanceof Error && err.message.includes('401')) {
          localStorage.removeItem(`customer_access_token_${storeHandle}`);
          router.replace(`/${storeHandle}/account/login`);
          return;
        }
        setLoadError(err instanceof Error ? err.message : 'Failed to load addresses');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeHandle]);

  async function handleDelete(addressId: string) {
    if (!window.confirm('Delete this address?')) return;
    const token = getToken();
    if (!token) return;
    setActionError(null);
    try {
      await storefrontApi.deleteCustomerAddress(storeHandle, token, addressId);
      setAddresses((prev) => prev.filter((a) => a.id !== addressId));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete address');
    }
  }

  async function handleSetDefault(addressId: string) {
    const token = getToken();
    if (!token) return;
    setActionError(null);
    try {
      const updated = await storefrontApi.updateCustomerAddress(storeHandle, token, addressId, {
        is_default: true,
      });
      setAddresses((prev) =>
        prev.map((a) =>
          a.id === addressId ? updated : { ...a, is_default: false },
        ),
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to set default address');
    }
  }

  async function handleAddAddress(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = getToken();
    if (!token) return;

    if (!formData.address1.trim() || !formData.city.trim() || !formData.country_code.trim()) {
      setFormError('Address line 1, city, and country code are required.');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const created = await storefrontApi.createCustomerAddress(storeHandle, token, {
        first_name: formData.first_name.trim() || null,
        last_name: formData.last_name.trim() || null,
        address1: formData.address1.trim(),
        address2: formData.address2.trim() || null,
        city: formData.city.trim(),
        province: formData.province.trim() || null,
        zip: formData.zip.trim() || null,
        country_code: formData.country_code.trim().toUpperCase(),
        phone: formData.phone.trim() || null,
      });
      setAddresses((prev) => [...prev, created]);
      setFormData(EMPTY_FORM);
      setShowAddForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create address');
    } finally {
      setSaving(false);
    }
  }

  function setField(key: keyof NewAddressForm) {
    return (v: string) => setFormData((prev) => ({ ...prev, [key]: v }));
  }

  if (loading) {
    return (
      <div className="py-12 flex justify-center">
        <svg className="h-6 w-6 animate-spin" style={{ color: 'var(--color-muted)' }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    );
  }

  if (loadError !== null) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {loadError}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold font-heading" style={{ color: 'var(--color-text)' }}>
          Addresses
        </h2>
        {!showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            className="h-9 rounded-md px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--color-accent)' }}
          >
            + Add New Address
          </button>
        )}
      </div>

      {actionError !== null && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {/* ─── Address cards ─── */}
      {addresses.length === 0 && !showAddForm && (
        <div
          className="rounded-lg border p-10 text-center"
          style={{ borderColor: 'var(--color-muted)' }}
        >
          <div className="text-4xl mb-3">📍</div>
          <p className="font-medium mb-1" style={{ color: 'var(--color-text)' }}>No saved addresses</p>
          <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
            Add an address to speed up checkout.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {addresses.map((addr) => (
          <div
            key={addr.id}
            className="rounded-lg border p-5"
            style={{ borderColor: 'var(--color-muted)' }}
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                {(addr.first_name ?? addr.last_name) && (
                  <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
                    {[addr.first_name, addr.last_name].filter(Boolean).join(' ')}
                  </p>
                )}
              </div>
              {addr.is_default ? (
                <span className="inline-block rounded-full bg-green-100 text-green-700 px-2.5 py-0.5 text-xs font-semibold">
                  Default
                </span>
              ) : (
                <span className="inline-block rounded-full bg-gray-100 text-gray-600 px-2.5 py-0.5 text-xs font-semibold">
                  Saved
                </span>
              )}
            </div>

            <div className="text-sm space-y-0.5 mb-4" style={{ color: 'var(--color-muted)' }}>
              <p>{addr.address1}</p>
              {addr.address2 && <p>{addr.address2}</p>}
              <p>
                {addr.city}
                {addr.province ? `, ${addr.province}` : ''}
                {addr.zip ? ` ${addr.zip}` : ''}
              </p>
              <p>{addr.country_code}</p>
              {addr.phone && <p>{addr.phone}</p>}
            </div>

            <div className="flex gap-3">
              {!addr.is_default && (
                <button
                  onClick={() => void handleSetDefault(addr.id)}
                  className="text-xs font-medium hover:opacity-70"
                  style={{ color: 'var(--color-accent)' }}
                >
                  Set as Default
                </button>
              )}
              <button
                onClick={() => void handleDelete(addr.id)}
                className="text-xs font-medium hover:opacity-70 text-red-500"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* ─── Add address form ─── */}
      {showAddForm && (
        <form
          onSubmit={(e) => void handleAddAddress(e)}
          className="mt-6 rounded-lg border p-6 space-y-4"
          style={{ borderColor: 'var(--color-muted)' }}
          noValidate
        >
          <h3 className="font-semibold" style={{ color: 'var(--color-text)' }}>
            New Address
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <Field label="First name" value={formData.first_name} onChange={setField('first_name')} />
            <Field label="Last name" value={formData.last_name} onChange={setField('last_name')} />
          </div>

          <Field
            label="Address line 1"
            value={formData.address1}
            onChange={setField('address1')}
            required
          />
          <Field
            label="Address line 2"
            value={formData.address2}
            onChange={setField('address2')}
          />

          <div className="grid grid-cols-2 gap-4">
            <Field label="City" value={formData.city} onChange={setField('city')} required />
            <Field label="State / Province" value={formData.province} onChange={setField('province')} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="ZIP / Postal code" value={formData.zip} onChange={setField('zip')} />
            <Field
              label="Country code"
              value={formData.country_code}
              onChange={setField('country_code')}
              required
              placeholder="e.g. IN, US"
            />
          </div>

          <Field label="Phone" value={formData.phone} onChange={setField('phone')} />

          {formError !== null && (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="h-10 rounded-md px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{ backgroundColor: 'var(--color-accent)' }}
            >
              {saving ? 'Saving…' : 'Save Address'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setFormData(EMPTY_FORM);
                setFormError(null);
              }}
              className="h-10 rounded-md px-5 border text-sm font-semibold transition-opacity hover:opacity-70"
              style={{
                borderColor: 'var(--color-muted)',
                color: 'var(--color-text)',
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
