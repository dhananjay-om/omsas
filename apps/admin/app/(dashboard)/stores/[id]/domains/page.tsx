'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { Domain } from '@omsaas/shared-types';

const SSL_BADGE: Record<string, string> = {
  pending: 'bg-gray-100 text-gray-700',
  provisioning: 'bg-blue-100 text-blue-700',
  active: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
};

export default function StoreDomainsPage() {
  const params = useParams<{ id: string }>();
  const storeId = params.id;

  const [domains, setDomains] = useState<Domain[]>([]);
  const [newDomain, setNewDomain] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function loadDomains() {
    const token = readAccessToken();
    if (!token) return;
    browserSdk(token)
      .listDomains(storeId)
      .then(setDomains)
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setLoadError(err.errors?.[0]?.message ?? 'Failed to load domains');
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadDomains();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  async function onAddDomain(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    setAdding(true);

    const token = readAccessToken();
    if (!token) return;

    try {
      await browserSdk(token).createDomain(storeId, { domain: newDomain, is_primary: false });
      setNewDomain('');
      setLoading(true);
      loadDomains();
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setAddError(e.errors?.[0]?.message ?? 'Failed to add domain');
    } finally {
      setAdding(false);
    }
  }

  async function onDeleteDomain(domainId: string) {
    setDeleteError(null);
    setDeletingId(domainId);

    const token = readAccessToken();
    if (!token) return;

    try {
      await browserSdk(token).deleteDomain(storeId, domainId);
      setDomains((prev) => prev.filter((d) => d.id !== domainId));
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setDeleteError(e.errors?.[0]?.message ?? 'Failed to delete domain');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Domains</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage custom domains for this store.
        </p>
      </div>

      <div className="rounded-md border bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
        SSL provisioning may take a few minutes after adding a domain.
      </div>

      {loadError ? <Alert variant="destructive">{loadError}</Alert> : null}
      {deleteError ? <Alert variant="destructive">{deleteError}</Alert> : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : domains.length === 0 ? (
        <p className="text-sm text-muted-foreground">No custom domains yet. Add one below.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th className="px-4 py-3 font-medium">Domain</th>
                <th className="px-4 py-3 font-medium">Primary</th>
                <th className="px-4 py-3 font-medium">SSL Status</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {domains.map((domain) => (
                <tr key={domain.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{domain.domain}</td>
                  <td className="px-4 py-3">
                    {domain.is_primary ? (
                      <span className="inline-block rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                        Primary
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${SSL_BADGE[domain.ssl_status] ?? 'bg-gray-100 text-gray-700'}`}
                    >
                      {domain.ssl_status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={deletingId === domain.id}
                      onClick={() => onDeleteDomain(domain.id)}
                    >
                      {deletingId === domain.id ? 'Deleting…' : 'Delete'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="space-y-4 border-t pt-6">
        <h2 className="text-lg font-medium">Add Domain</h2>
        {addError ? <Alert variant="destructive">{addError}</Alert> : null}
        <form onSubmit={onAddDomain} className="flex gap-3">
          <div className="flex-1 space-y-1">
            <Label htmlFor="domain" className="sr-only">Domain</Label>
            <Input
              id="domain"
              type="text"
              required
              placeholder="shop.example.com"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={adding}>
            {adding ? 'Adding…' : 'Add Domain'}
          </Button>
        </form>
      </div>
    </div>
  );
}
