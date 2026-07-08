'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { Menu, MenuItem } from '@omsaas/shared-types';

const LINK_TYPE_OPTIONS = [
  { value: 'url', label: 'URL' },
  { value: 'page', label: 'Page' },
  { value: 'collection', label: 'Collection' },
  { value: 'product', label: 'Product' },
  { value: 'blog_post', label: 'Blog Post' },
] as const;

type LinkType = 'url' | 'page' | 'collection' | 'product' | 'blog_post';

function flattenItems(items: MenuItem[]): MenuItem[] {
  const result: MenuItem[] = [];
  function walk(nodes: MenuItem[]) {
    for (const node of nodes) {
      result.push(node);
      if (node.children && node.children.length > 0) {
        walk(node.children as MenuItem[]);
      }
    }
  }
  walk(items);
  return result;
}

export default function MenuEditorPage() {
  const { id: storeId, menuId } = useParams<{ id: string; menuId: string }>();

  const [menu, setMenu] = useState<Menu | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Add item form
  const [itemTitle, setItemTitle] = useState('');
  const [itemLinkType, setItemLinkType] = useState<LinkType>('url');
  const [itemLinkValue, setItemLinkValue] = useState('');
  const [itemPosition, setItemPosition] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;
    browserSdk(token)
      .getMenu(storeId, menuId)
      .then(setMenu)
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setLoadError(err.errors?.[0]?.message ?? 'Failed to load menu');
      })
      .finally(() => setLoading(false));
  }, [storeId, menuId]);

  async function onAddItem(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    setAdding(true);

    const token = readAccessToken();
    if (!token) return;

    try {
      const item = await browserSdk(token).addMenuItem(storeId, menuId, {
        title: itemTitle,
        link_type: itemLinkType,
        link_value: itemLinkValue || undefined,
        position: itemPosition ? parseInt(itemPosition, 10) : undefined,
      });
      setMenu((prev) =>
        prev
          ? { ...prev, items: [...(prev.items ?? []), item] }
          : prev,
      );
      setItemTitle('');
      setItemLinkType('url');
      setItemLinkValue('');
      setItemPosition('');
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setAddError(e.errors?.[0]?.message ?? 'Failed to add menu item');
    } finally {
      setAdding(false);
    }
  }

  async function onDeleteItem(itemId: string) {
    setDeleteError(null);
    setDeletingId(itemId);

    const token = readAccessToken();
    if (!token) return;

    try {
      await browserSdk(token).removeMenuItem(storeId, menuId, itemId);
      setMenu((prev) => {
        if (!prev) return prev;
        const flatItems = flattenItems(prev.items ?? []);
        const remaining = flatItems.filter((i) => i.id !== itemId);
        return { ...prev, items: remaining };
      });
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setDeleteError(e.errors?.[0]?.message ?? 'Failed to delete item');
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (loadError) return <Alert variant="destructive">{loadError}</Alert>;
  if (!menu) return null;

  const flatItems = flattenItems(menu.items ?? []);

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <Link
          href={`/stores/${storeId}/menus`}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Menus
        </Link>
        <h1 className="text-2xl font-semibold">{menu.title}</h1>
        <span className="text-sm text-muted-foreground">/{menu.handle}</span>
      </div>

      {deleteError ? <Alert variant="destructive">{deleteError}</Alert> : null}

      <section className="space-y-4">
        <h2 className="text-base font-medium">Items</h2>
        {flatItems.length === 0 ? (
          <p className="text-sm text-muted-foreground">No items yet. Add one below.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Link Type</th>
                  <th className="px-4 py-3 font-medium">Link Value</th>
                  <th className="px-4 py-3 font-medium">Position</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {flatItems.map((item) => (
                  <tr key={item.id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium">{item.title}</td>
                    <td className="px-4 py-3 text-muted-foreground">{item.link_type}</td>
                    <td className="px-4 py-3 text-muted-foreground">{item.link_value ?? '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{item.position}</td>
                    <td className="px-4 py-3">
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={deletingId === item.id}
                        onClick={() => onDeleteItem(item.id)}
                      >
                        {deletingId === item.id ? 'Deleting…' : 'Delete'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="rounded-lg border p-6 space-y-4">
        <h2 className="text-base font-medium">Add Item</h2>
        {addError ? <Alert variant="destructive">{addError}</Alert> : null}
        <form onSubmit={onAddItem} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="item-title">Title *</Label>
              <Input
                id="item-title"
                type="text"
                required
                placeholder="e.g. Home"
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-link-type">Link Type</Label>
              <select
                id="item-link-type"
                value={itemLinkType}
                onChange={(e) => setItemLinkType(e.target.value as LinkType)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {LINK_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="item-link-value">
                {itemLinkType === 'url' ? 'URL' : 'Resource ID / Handle'}
              </Label>
              <Input
                id="item-link-value"
                type="text"
                placeholder={itemLinkType === 'url' ? 'https://example.com' : 'UUID or handle'}
                value={itemLinkValue}
                onChange={(e) => setItemLinkValue(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-position">Position</Label>
              <Input
                id="item-position"
                type="number"
                min="0"
                step="1"
                placeholder="0"
                value={itemPosition}
                onChange={(e) => setItemPosition(e.target.value)}
              />
            </div>
          </div>

          <Button type="submit" disabled={adding}>
            {adding ? 'Adding…' : 'Add Item'}
          </Button>
        </form>
      </div>
    </div>
  );
}
