'use client';

import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { browserSdk, readAccessToken } from '@/lib/sdk';
import type { OnboardingChecklist, OnboardingStep } from '@omsaas/shared-types';

export default function OnboardingPage() {
  const [checklist, setChecklist] = useState<OnboardingChecklist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completing, setCompleting] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) return;
    browserSdk(token)
      .getOnboardingChecklist()
      .then((result) => setChecklist(result))
      .catch((err: { errors?: Array<{ message: string }> }) => {
        setError(err.errors?.[0]?.message ?? 'Failed to load onboarding checklist');
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleComplete(step: OnboardingStep) {
    const token = readAccessToken();
    if (!token) return;
    setCompleting(step.key);
    setActionError(null);
    try {
      const updated = await browserSdk(token).completeOnboardingStep(step.key);
      setChecklist((prev) => {
        if (!prev) return prev;
        const steps = prev.steps.map((s) => (s.key === step.key ? updated : s));
        const completedCount = steps.filter((s) => s.completed).length;
        const percentage = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;
        return { steps, completion_percentage: percentage };
      });
    } catch (err: unknown) {
      const apiErr = err as { errors?: Array<{ message: string }> };
      setActionError(apiErr.errors?.[0]?.message ?? 'Failed to complete step');
    } finally {
      setCompleting(null);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  if (error) {
    return <Alert variant="destructive">{error}</Alert>;
  }

  if (!checklist) {
    return null;
  }

  const { steps, completion_percentage } = checklist;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold">Get Started</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Complete these steps to set up your store.
        </p>
      </div>

      {actionError ? <Alert variant="destructive">{actionError}</Alert> : null}

      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">Setup Progress</span>
          <span className="text-muted-foreground">{completion_percentage}% complete</span>
        </div>
        <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${completion_percentage}%` }}
            role="progressbar"
            aria-valuenow={completion_percentage}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
      </div>

      {/* Steps */}
      <div className="space-y-3">
        {steps.map((step) => (
          <div
            key={step.key}
            className={`flex items-start justify-between rounded-lg border bg-card px-4 py-3 ${
              step.completed ? 'opacity-75' : ''
            }`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  step.completed
                    ? 'bg-green-500 text-white'
                    : 'border-2 border-muted-foreground text-muted-foreground'
                }`}
                aria-hidden="true"
              >
                {step.completed ? '✓' : '○'}
              </span>
              <div>
                <p className={`text-sm font-medium ${step.completed ? 'line-through text-muted-foreground' : ''}`}>
                  {step.label}
                </p>
                {step.completed && step.completed_at ? (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Completed {new Date(step.completed_at).toLocaleDateString()}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="ml-4 flex-shrink-0">
              {step.completed ? (
                <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                  Done
                </span>
              ) : (
                <button
                  type="button"
                  disabled={completing === step.key}
                  onClick={() => handleComplete(step)}
                  className="inline-flex h-8 items-center justify-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                  {completing === step.key ? 'Saving…' : 'Complete'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {completion_percentage === 100 ? (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3">
          <p className="text-sm font-medium text-green-800">
            All steps complete — your store is ready!
          </p>
        </div>
      ) : null}
    </div>
  );
}
