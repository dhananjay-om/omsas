'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { Menu } from '@omsaas/shared-types';

function deriveHandle(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

export default function MenusListPage() {
  const { id: storeId } = useParams<{ id: string }>();

  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New menu form state
  const [newTitle, setNewTitle] = useState('');
  const [newHandle, setNewHandle] = useState('');
  const [newHandleEdited, setNewHandleEdited] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    fetchMenus();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  function fetchMenus() {
    const token = readAccessToken();
    if (!token) return;
    setLoading(true);
    browserSdk(token)
      .listMenus(storeId)
      .then(setMenus)
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load menus');
      })
      .finally(() => setLoading(false));
  }

  function handleNewTitleChange(value: string) {
    setNewTitle(value);
    if (!newHandleEdited) {
      setNewHandle(deriveHandle(value));
    }
  }

  function handleNewHandleChange(value: string) {
    setNewHandleEdited(true);
    setNewHandle(deriveHandle(value));
  }

  async function onCreateMenu(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);

    const token = readAccessToken();
    if (!token) return;

    try {
      const menu = await browserSdk(token).createMenu(storeId, {
        title: newTitle,
        handle: newHandle,
      });
      setMenus((prev) => [...prev, menu]);
      setNewTitle('');
      setNewHandle('');
      setNewHandleEdited(false);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setCreateError(e.errors?.[0]?.message ?? 'Failed to create menu');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Menus</h1>
      </div>

      {error ? <Alert variant="destructive">{error}</Alert> : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : menus.length === 0 ? (
        <div className="rounded-lg border bg-card p-10 text-center">
          <p className="text-muted-foreground">No menus yet. Create your first menu below.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Handle</th>
                <th className="px-4 py-3 font-medium">Items</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {menus.map((menu) => (
                <tr key={menu.id} className="border-b last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{menu.title}</td>
                  <td className="px-4 py-3 text-muted-foreground">{menu.handle}</td>
                  <td className="px-4 py-3 text-muted-foreground">{menu.item_count ?? menu.items?.length ?? 0}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/stores/${storeId}/menus/${menu.id}`}
                      className="text-sm text-primary hover:underline"
                    >
                      Manage
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="rounded-lg border p-6 space-y-4">
        <h2 className="text-base font-medium">Create New Menu</h2>
        {createError ? <Alert variant="destructive">{createError}</Alert> : null}
        <form onSubmit={onCreateMenu} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="new-title">Title *</Label>
              <Input
                id="new-title"
                type="text"
                required
                placeholder="e.g. Main Navigation"
                value={newTitle}
                onChange={(e) => handleNewTitleChange(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-handle">Handle *</Label>
              <Input
                id="new-handle"
                type="text"
                required
                placeholder="main-navigation"
                value={newHandle}
                onChange={(e) => handleNewHandleChange(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" disabled={creating}>
            {creating ? 'Creating…' : 'Create Menu'}
          </Button>
        </form>
      </div>
    </div>
  );
}
