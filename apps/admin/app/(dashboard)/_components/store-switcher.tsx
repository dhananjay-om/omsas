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
    return <div className="px-2"><span className="text-xs text-gray-500">No stores yet</span></div>;
  }

  return (
    <div className="px-2">
      <select
        value={active}
        onChange={(e) => setActive(e.target.value)}
        className="w-full rounded border border-gray-700 bg-gray-800 px-2 py-1 text-xs text-gray-200 focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
        aria-label="Store"
      >
        {stores.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>
    </div>
  );
}
