'use client';

import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { readAccessToken } from '@/lib/sdk';

// ---- Types ---------------------------------------------------------------

interface SubscriptionPlanFeatures {
  unlimited_products?: boolean;
  custom_domain?: boolean;
  analytics?: 'basic' | 'advanced' | 'full';
  support?: 'email' | 'priority' | 'dedicated';
  api_access?: boolean;
  white_label?: boolean;
}

interface SubscriptionPlan {
  id: string;
  name: string;
  handle: string;
  price_monthly: string;
  price_yearly: string;
  features: SubscriptionPlanFeatures;
  max_products: number;
  max_stores: number;
  trial_days: number;
  is_active: boolean;
}

interface Subscription {
  id: string;
  tenant_id: string;
  plan_id: string;
  plan: SubscriptionPlan;
  status: 'trialing' | 'active' | 'past_due' | 'paused' | 'cancelled';
  billing_interval: string;
  current_period_start: string;
  current_period_end: string;
  trial_ends_at: string | null;
  cancelled_at: string | null;
  cancel_at_period_end: boolean;
}

interface Invoice {
  id: string;
  invoice_number?: string;
  period_start: string;
  period_end: string;
  amount: string;
  status: string;
  paid_at: string | null;
}

// ---- Constants -----------------------------------------------------------

const STATUS_COLOR: Record<string, string> = {
  trialing: 'bg-blue-100 text-blue-800',
  active: 'bg-green-100 text-green-800',
  past_due: 'bg-yellow-100 text-yellow-800',
  paused: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-700',
};

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';

// ---- API helper ----------------------------------------------------------

async function billFetch<T>(
  method: string,
  url: string,
  token: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  if (res.status === 204) return undefined as T;
  const json = (await res.json()) as {
    data?: T;
    errors?: Array<{ message: string; code?: string }>;
  };
  if (!res.ok) throw new Error(json.errors?.[0]?.message ?? 'Request failed');
  return json.data as T;
}

// ---- Helpers -------------------------------------------------------------

function getTrialDaysLeft(trialEndsAt: string | null): number | null {
  if (!trialEndsAt) return null;
  const diff = new Date(trialEndsAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function getPlanFeatures(plan: SubscriptionPlan): string[] {
  const f = plan.features;
  const feats: string[] = [];
  feats.push(
    plan.max_stores === 0
      ? 'Unlimited stores'
      : `${plan.max_stores} store${plan.max_stores > 1 ? 's' : ''}`,
  );
  feats.push(
    plan.max_products === 0
      ? 'Unlimited products'
      : `${plan.max_products.toLocaleString('en-IN')} products`,
  );
  if (f.analytics === 'basic') feats.push('Basic analytics');
  if (f.analytics === 'advanced') feats.push('Advanced analytics');
  if (f.analytics === 'full') feats.push('Full analytics + AI');
  if (f.custom_domain) feats.push('Custom domain');
  if (f.api_access) feats.push('API access');
  if (f.white_label) feats.push('White label');
  if (f.support === 'email') feats.push('Email support');
  if (f.support === 'priority') feats.push('Priority support');
  if (f.support === 'dedicated') feats.push('Dedicated support');
  return feats;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatPeriod(start: string, end: string): string {
  const s = new Date(start);
  const e = new Date(end);
  if (s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear()) {
    const month = s.toLocaleDateString('en-IN', { month: 'short' });
    return `${month} ${s.getDate()} – ${e.getDate()}, ${e.getFullYear()}`;
  }
  return `${formatDate(start)} – ${formatDate(end)}`;
}

// ---- Loading Skeleton ----------------------------------------------------

function LoadingSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-7 w-48 animate-pulse rounded bg-muted" />
      <div className="h-20 animate-pulse rounded-lg bg-muted" />
      <div className="h-36 animate-pulse rounded-lg bg-muted" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-72 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
      <div className="h-48 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

// ---- Main Page -----------------------------------------------------------

export default function BillingPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subscribingId, setSubscribingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [canceling, setCanceling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadData() {
    const token = readAccessToken();
    if (!token) return;
    setLoading(true);
    setError(null);
    setActionError(null);

    try {
      const [fetchedPlans, fetchedSub, fetchedInvoices] = await Promise.all([
        billFetch<SubscriptionPlan[]>('GET', `${API}/api/v1/billing/plans`, token),
        // 404 means no active subscription — treat as null
        billFetch<Subscription>('GET', `${API}/api/v1/billing/subscription`, token).catch(
          () => null,
        ),
        billFetch<Invoice[]>('GET', `${API}/api/v1/billing/invoices`, token).catch(
          () => [] as Invoice[],
        ),
      ]);
      setPlans((fetchedPlans ?? []).filter((p) => p.is_active));
      setSubscription(fetchedSub ?? null);
      setInvoices(fetchedInvoices ?? []);
    } catch (err) {
      setError((err as Error).message ?? 'Failed to load billing data');
    } finally {
      setLoading(false);
    }
  }

  async function onSubscribe(planId: string) {
    const token = readAccessToken();
    if (!token) return;
    setActionError(null);
    setSubscribingId(planId);
    try {
      const sub = await billFetch<Subscription>(
        'POST',
        `${API}/api/v1/billing/subscribe`,
        token,
        { plan_id: planId, billing_interval: 'monthly' },
      );
      setSubscription(sub);
    } catch (err) {
      setActionError((err as Error).message ?? 'Failed to subscribe');
    } finally {
      setSubscribingId(null);
    }
  }

  async function onCancel() {
    if (!confirmCancel) {
      setConfirmCancel(true);
      return;
    }
    const token = readAccessToken();
    if (!token) return;
    setActionError(null);
    setCanceling(true);
    try {
      await billFetch<void>('POST', `${API}/api/v1/billing/cancel`, token);
      setSubscription((prev) => (prev ? { ...prev, cancel_at_period_end: true } : prev));
      setConfirmCancel(false);
    } catch (err) {
      setActionError((err as Error).message ?? 'Failed to cancel subscription');
    } finally {
      setCanceling(false);
    }
  }

  const daysLeft =
    subscription?.status === 'trialing'
      ? getTrialDaysLeft(subscription.trial_ends_at)
      : null;

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="space-y-10">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-semibold">Billing &amp; Subscription</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your subscription plan and billing details.
        </p>
      </div>

      {error ? <Alert variant="destructive">{error}</Alert> : null}
      {actionError ? <Alert variant="destructive">{actionError}</Alert> : null}

      {/* ── Trial Banner ───────────────────────────────────────────────── */}
      {subscription?.status === 'trialing' && daysLeft !== null ? (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-blue-900">
                &#8987; Free trial &mdash; {daysLeft} day{daysLeft !== 1 ? 's' : ''} remaining
              </p>
              <p className="mt-1 text-sm text-blue-700">
                Subscribe now to avoid interruption
              </p>
            </div>
            <div className="w-32 shrink-0 rounded-full bg-blue-200 h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{
                  width: `${Math.min(100, ((7 - (daysLeft ?? 7)) / 7) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* ── Suspended Banner ───────────────────────────────────────────── */}
      {subscription?.status === 'paused' ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="font-semibold text-red-900">&#128274; Account Suspended</p>
          <p className="mt-1 text-sm text-red-700">
            Your trial has expired. Subscribe to restore access.
          </p>
        </div>
      ) : null}

      {/* ── Current Subscription ───────────────────────────────────────── */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Current Subscription</h2>

        {subscription ? (
          <div className="rounded-lg border bg-card p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-base font-semibold">
                  {subscription.plan?.name ?? 'Unknown Plan'}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  &#8377;
                  {Number(subscription.plan?.price_monthly ?? 0).toLocaleString('en-IN')}/mo
                  &bull; {subscription.billing_interval} billing
                </p>
              </div>
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize ${STATUS_COLOR[subscription.status] ?? 'bg-gray-100 text-gray-700'}`}
              >
                {subscription.status.replace('_', ' ')}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-sm">
              <div className="rounded-md bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground">Current period</p>
                <p className="mt-0.5 font-medium">
                  {formatPeriod(
                    subscription.current_period_start,
                    subscription.current_period_end,
                  )}
                </p>
              </div>
              {subscription.trial_ends_at ? (
                <div className="rounded-md bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">Trial ends</p>
                  <p className="mt-0.5 font-medium">
                    {formatDate(subscription.trial_ends_at)}
                  </p>
                </div>
              ) : null}
            </div>

            {subscription.cancel_at_period_end ? (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Your subscription will cancel at the end of the current billing period.
              </div>
            ) : null}

            {!subscription.cancel_at_period_end && subscription.status === 'active' ? (
              <div className="border-t pt-4 space-y-3">
                {confirmCancel ? (
                  <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-4 space-y-3">
                    <p className="text-sm font-medium text-destructive">
                      Are you sure you want to cancel? You will retain access until the
                      current period ends.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <Button
                        variant="destructive"
                        disabled={canceling}
                        onClick={() => void onCancel()}
                      >
                        {canceling ? 'Canceling…' : 'Yes, Cancel'}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setConfirmCancel(false)}
                      >
                        Keep Subscription
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button variant="outline" onClick={() => void onCancel()}>
                    Cancel Subscription
                  </Button>
                )}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="rounded-lg border bg-card p-8 text-center">
            <p className="text-muted-foreground">
              No active subscription. Choose a plan below.
            </p>
          </div>
        )}
      </section>

      {/* ── Available Plans ────────────────────────────────────────────── */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Available Plans</h2>

        {plans.length === 0 ? (
          <p className="text-sm text-muted-foreground">No plans available.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {plans.map((plan) => {
              const isCurrentPlan = subscription?.plan_id === plan.id;
              const isActivePlan = isCurrentPlan && subscription?.status === 'active';
              const isTrialingPlan = isCurrentPlan && subscription?.status === 'trialing';
              const isPopular = plan.handle === 'growth';
              const features = getPlanFeatures(plan);
              const priceMonthly = Number(plan.price_monthly).toLocaleString('en-IN');
              const priceYearly = Number(plan.price_yearly).toLocaleString('en-IN');

              let btnLabel = 'Subscribe';
              if (isActivePlan) {
                btnLabel = 'Current Plan';
              } else if (isTrialingPlan) {
                btnLabel = 'Start Plan';
              } else if (subscription?.status === 'active') {
                const currentIdx = plans.findIndex(
                  (p) => p.id === subscription.plan_id,
                );
                const thisIdx = plans.findIndex((p) => p.id === plan.id);
                btnLabel = thisIdx > currentIdx ? 'Upgrade' : 'Downgrade';
              }

              const isBusy = subscribingId === plan.id;

              return (
                <div
                  key={plan.id}
                  className={`relative flex flex-col rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md ${
                    isCurrentPlan
                      ? 'border-primary ring-2 ring-primary/20'
                      : isPopular
                        ? 'border-indigo-300'
                        : ''
                  }`}
                >
                  {isPopular ? (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
                        Popular
                      </span>
                    </div>
                  ) : null}

                  <div className="flex-1 space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold">{plan.name}</h3>
                        {isCurrentPlan ? (
                          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                            Current
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-2">
                        <p className="text-2xl font-bold">
                          &#8377;{priceMonthly}
                          <span className="text-sm font-normal text-muted-foreground">
                            /mo
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          &#8377;{priceYearly}/yr{' '}
                          <span className="font-medium text-green-600">(save 17%)</span>
                        </p>
                      </div>
                    </div>

                    {plan.trial_days > 0 ? (
                      <p className="text-xs font-medium text-blue-600">
                        {plan.trial_days}-day free trial
                      </p>
                    ) : null}

                    <ul className="space-y-1.5 text-sm text-muted-foreground">
                      {features.map((feat) => (
                        <li key={feat} className="flex items-center gap-2">
                          <span className="shrink-0 text-green-500">&#10003;</span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Button
                    className="mt-6 w-full"
                    variant={isPopular && !isActivePlan ? 'default' : 'outline'}
                    disabled={isActivePlan || isBusy}
                    onClick={() => void onSubscribe(plan.id)}
                  >
                    {isBusy ? 'Subscribing…' : btnLabel}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Billing History ────────────────────────────────────────────── */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Billing History</h2>

        {invoices.length === 0 ? (
          <div className="rounded-lg border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">No invoices yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">PDF</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => {
                  const invStatusClass =
                    inv.status === 'paid'
                      ? 'bg-green-100 text-green-800'
                      : inv.status === 'open'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-gray-100 text-gray-700';

                  return (
                    <tr
                      key={inv.id}
                      className="border-b last:border-0 hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {inv.invoice_number ?? inv.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDate(inv.period_start)} &ndash; {formatDate(inv.period_end)}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        &#8377;{Number(inv.amount).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${invStatusClass}`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {inv.paid_at ? formatDate(inv.paid_at) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <a
                          href={`${API}/api/v1/billing/invoices/${inv.id}/pdf`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors hover:bg-muted"
                        >
                          &#8659; PDF
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
