'use client';

import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { Invitation, TenantMembershipRole } from '@omsaas/shared-types';

const ROLES: { value: TenantMembershipRole; label: string }[] = [
  { value: 'merchant_admin', label: 'Merchant Admin' },
  { value: 'store_manager', label: 'Store Manager' },
  { value: 'store_staff', label: 'Store Staff' },
];

export default function TeamPage() {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<TenantMembershipRole>('store_staff');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [inviting, setInviting] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  function loadInvitations() {
    const token = readAccessToken();
    if (!token) return;
    browserSdk(token)
      .listInvitations()
      .then((rows) => setInvitations(rows.filter((inv) => inv.accepted_at === null)))
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setLoadError(err.errors?.[0]?.message ?? 'Failed to load invitations');
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadInvitations();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSendInvite(e: React.FormEvent) {
    e.preventDefault();
    setInviteError(null);
    setSuccessMessage(null);
    setInviting(true);

    const token = readAccessToken();
    if (!token) return;

    try {
      await browserSdk(token).inviteTeamMember({ email: inviteEmail, role: inviteRole });
      setSuccessMessage(`Invitation sent to ${inviteEmail}`);
      setInviteEmail('');
      setLoading(true);
      loadInvitations();
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setInviteError(e.errors?.[0]?.message ?? 'Failed to send invitation');
    } finally {
      setInviting(false);
    }
  }

  async function onCancelInvitation(id: string) {
    setCancelError(null);
    setCancellingId(id);

    const token = readAccessToken();
    if (!token) return;

    try {
      await browserSdk(token).cancelInvitation(id);
      setInvitations((prev) => prev.filter((inv) => inv.id !== id));
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setCancelError(e.errors?.[0]?.message ?? 'Failed to cancel invitation');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Team</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage team members and pending invitations.
        </p>
      </div>

      {loadError ? <Alert variant="destructive">{loadError}</Alert> : null}
      {cancelError ? <Alert variant="destructive">{cancelError}</Alert> : null}
      {successMessage ? <Alert>{successMessage}</Alert> : null}

      <div className="space-y-4">
        <h2 className="text-lg font-medium">Pending Invitations</h2>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : invitations.length === 0 ? (
          <p className="text-sm text-muted-foreground">No pending invitations.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Expires</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invitations.map((inv) => (
                  <tr key={inv.id} className="border-b last:border-0">
                    <td className="px-4 py-3">{inv.email}</td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                        {inv.role.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(inv.expires_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={cancellingId === inv.id}
                        onClick={() => onCancelInvitation(inv.id)}
                      >
                        {cancellingId === inv.id ? 'Cancelling…' : 'Cancel'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="space-y-4 border-t pt-6">
        <h2 className="text-lg font-medium">Invite Team Member</h2>
        {inviteError ? <Alert variant="destructive">{inviteError}</Alert> : null}
        <form onSubmit={onSendInvite} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="invite-email">Email address</Label>
            <Input
              id="invite-email"
              type="email"
              required
              placeholder="colleague@example.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="invite-role">Role</Label>
            <select
              id="invite-role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as TenantMembershipRole)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Button type="submit" disabled={inviting}>
              {inviting ? 'Sending…' : 'Send Invite'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
