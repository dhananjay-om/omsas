'use client';

import { useEffect, useState } from 'react';

import { browserSdk, readAccessToken } from '@/lib/sdk';

interface StoreLite { id: string; name: string }

export function StoreSwitcher() {
  const [stores, setStores] = useState<StoreLite[]>([]);
  const [active, setActive] = useState<string>('');

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;
    browserSdk(token)
      .listStores()
      .then((rows) => {
        setStores(rows);
        if (rows[0]) setActive(rows[0].id);
      })
      .catch(() => undefined);
  }, []);

  if (stores.length === 0) {
    return <span className="text-xs text-muted-foreground">No stores yet</span>;
  }

  return (
    <select
      value={active}
      onChange={(e) => setActive(e.target.value)}
      className="rounded border bg-background px-2 py-1 text-sm"
      aria-label="Store"
    >
      {stores.map((s) => (
        <option key={s.id} value={s.id}>{s.name}</option>
      ))}
    </select>
  );
}
