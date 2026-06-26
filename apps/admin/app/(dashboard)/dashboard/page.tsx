'use client';

import { useSearchParams } from 'next/navigation';

import { Alert } from '@/components/ui/alert';

export default function DashboardPage() {
  const params = useSearchParams();
  const welcome = params.get('welcome') === '1';

  return (
    <div className="space-y-6">
      {welcome ? <Alert>Welcome aboard. We sent a verification link to your email.</Alert> : null}
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-muted-foreground">
        Phase 1 stub. Catalog, orders, marketing modules will land in subsequent phases.
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        {['GMV (last 7d)', 'Orders (last 7d)', 'New customers (last 7d)'].map((label) => (
          <div key={label} className="rounded-lg border bg-card p-4">
            <div className="text-xs uppercase text-muted-foreground">{label}</div>
            <div className="mt-1 text-2xl font-semibold">—</div>
          </div>
        ))}
      </div>
    </div>
  );
}
