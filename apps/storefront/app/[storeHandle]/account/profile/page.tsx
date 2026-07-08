'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { storefrontApi, type CustomerProfile } from '@/lib/api';

function Field({
  label,
  type = 'text',
  value,
  onChange,
  autoComplete,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
        {label}
      </label>
      <input
        type={type}
        value={value}
        autoComplete={autoComplete}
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

function Alert({ type, message }: { type: 'success' | 'error'; message: string }) {
  return (
    <div
      className={`rounded-md border px-4 py-3 text-sm ${
        type === 'success'
          ? 'border-green-200 bg-green-50 text-green-700'
          : 'border-red-200 bg-red-50 text-red-700'
      }`}
    >
      {message}
    </div>
  );
}

export default function ProfilePage() {
  const params = useParams<{ storeHandle: string }>();
  const storeHandle = params.storeHandle;
  const router = useRouter();

  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Profile form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [acceptsMarketing, setAcceptsMarketing] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileAlert, setProfileAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordAlert, setPasswordAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    const token = localStorage.getItem(`customer_access_token_${storeHandle}`);
    if (!token) {
      router.replace(`/${storeHandle}/account/login`);
      return;
    }

    storefrontApi
      .getCustomerProfile(storeHandle, token)
      .then((data) => {
        setProfile(data);
        setFirstName(data.first_name ?? '');
        setLastName(data.last_name ?? '');
        setPhone(data.phone ?? '');
        setAcceptsMarketing(data.accepts_marketing);
      })
      .catch((err) => {
        if (err instanceof Error && err.message.includes('401')) {
          localStorage.removeItem(`customer_access_token_${storeHandle}`);
          router.replace(`/${storeHandle}/account/login`);
          return;
        }
        setLoadError(err instanceof Error ? err.message : 'Failed to load profile');
      })
      .finally(() => setLoading(false));
  }, [storeHandle, router]);

  async function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = localStorage.getItem(`customer_access_token_${storeHandle}`);
    if (!token) return;

    setProfileSaving(true);
    setProfileAlert(null);
    try {
      const updated = await storefrontApi.updateCustomerProfile(storeHandle, token, {
        first_name: firstName.trim() || null,
        last_name: lastName.trim() || null,
        phone: phone.trim() || null,
        accepts_marketing: acceptsMarketing,
      });
      setProfile(updated);
      // Update cached customer info
      localStorage.setItem(
        `customer_info_${storeHandle}`,
        JSON.stringify({
          email: updated.email,
          first_name: updated.first_name,
          last_name: updated.last_name,
        }),
      );
      setProfileAlert({ type: 'success', message: 'Profile updated successfully.' });
    } catch (err) {
      setProfileAlert({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update profile.',
      });
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = localStorage.getItem(`customer_access_token_${storeHandle}`);
    if (!token) return;

    if (!currentPassword) {
      setPasswordAlert({ type: 'error', message: 'Current password is required.' });
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setPasswordAlert({ type: 'error', message: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordAlert({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    setPasswordSaving(true);
    setPasswordAlert(null);
    try {
      await storefrontApi.changePassword(storeHandle, token, {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordAlert({ type: 'success', message: 'Password updated successfully.' });
    } catch (err) {
      setPasswordAlert({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to change password.',
      });
    } finally {
      setPasswordSaving(false);
    }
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
    <div className="max-w-lg space-y-8">
      <h2 className="text-xl font-bold font-heading" style={{ color: 'var(--color-text)' }}>
        Profile
      </h2>

      {/* ─── Profile section ─── */}
      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        className="rounded-lg border p-6 space-y-5"
        style={{ borderColor: 'var(--color-muted)' }}
      >
        <h3 className="font-semibold" style={{ color: 'var(--color-text)' }}>
          Personal Information
        </h3>

        {profile && (
          <div>
            <p className="text-xs mb-1" style={{ color: 'var(--color-muted)' }}>Email</p>
            <p className="text-sm" style={{ color: 'var(--color-text)' }}>{profile.email}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Field
            label="First name"
            value={firstName}
            onChange={setFirstName}
            autoComplete="given-name"
          />
          <Field
            label="Last name"
            value={lastName}
            onChange={setLastName}
            autoComplete="family-name"
          />
        </div>

        <Field
          label="Phone"
          type="tel"
          value={phone}
          onChange={setPhone}
          autoComplete="tel"
        />

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={acceptsMarketing}
            onChange={(e) => setAcceptsMarketing(e.target.checked)}
            className="mt-0.5 shrink-0"
          />
          <span className="text-sm" style={{ color: 'var(--color-muted)' }}>
            Subscribe to marketing emails
          </span>
        </label>

        {profileAlert !== null && (
          <Alert type={profileAlert.type} message={profileAlert.message} />
        )}

        <button
          type="submit"
          disabled={profileSaving}
          className="h-10 rounded-md px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          style={{ backgroundColor: 'var(--color-accent)' }}
        >
          {profileSaving ? 'Saving…' : 'Save Changes'}
        </button>
      </form>

      {/* ─── Password section ─── */}
      <form
        onSubmit={(e) => void handleChangePassword(e)}
        className="rounded-lg border p-6 space-y-5"
        style={{ borderColor: 'var(--color-muted)' }}
      >
        <h3 className="font-semibold" style={{ color: 'var(--color-text)' }}>
          Change Password
        </h3>

        <Field
          label="Current password"
          type="password"
          value={currentPassword}
          onChange={setCurrentPassword}
          autoComplete="current-password"
        />
        <Field
          label="New password"
          type="password"
          value={newPassword}
          onChange={setNewPassword}
          autoComplete="new-password"
        />
        <Field
          label="Confirm new password"
          type="password"
          value={confirmNewPassword}
          onChange={setConfirmNewPassword}
          autoComplete="new-password"
        />

        {passwordAlert !== null && (
          <Alert type={passwordAlert.type} message={passwordAlert.message} />
        )}

        <button
          type="submit"
          disabled={passwordSaving}
          className="h-10 rounded-md px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          style={{ backgroundColor: 'var(--color-accent)' }}
        >
          {passwordSaving ? 'Updating…' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
