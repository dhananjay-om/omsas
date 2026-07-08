'use client';

import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { browserSdk, readAccessToken } from '@/lib/sdk';

interface EnrollResult {
  secret: string;
  otpauth_url: string;
  recovery_codes: string[];
}

export default function MfaSettingsPage() {
  const [enroll, setEnroll] = useState<EnrollResult | null>(null);
  const [code, setCode] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setError(null);
    const token = readAccessToken();
    if (!token) return;
    try {
      const res = await browserSdk(token).mfaEnroll();
      setEnroll(res);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setError(e.errors?.[0]?.message ?? 'Failed to start enrollment');
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const token = readAccessToken();
    if (!token) return;
    try {
      await browserSdk(token).mfaVerify({ code });
      setDone(true);
    } catch (err) {
      const e = err as { errors?: Array<{ message: string }> };
      setError(e.errors?.[0]?.message ?? 'Verification failed');
    }
  }

  if (done) {
    return (
      <div className="max-w-lg space-y-4">
        <h1 className="text-2xl font-semibold">Two-factor authentication</h1>
        <Alert>2FA enabled. Use your authenticator app on next sign-in.</Alert>
      </div>
    );
  }

  return (
    <div className="max-w-lg space-y-4">
      <h1 className="text-2xl font-semibold">Two-factor authentication</h1>
      {error ? <Alert variant="destructive">{error}</Alert> : null}

      {!enroll ? (
        <>
          <p className="text-sm text-muted-foreground">
            Strongly recommended. You will need an authenticator app (Google Authenticator, 1Password, Authy).
          </p>
          <Button onClick={start}>Begin enrollment</Button>
        </>
      ) : (
        <form onSubmit={verify} className="space-y-4">
          <div className="space-y-1 rounded border p-3 text-xs">
            <div className="font-medium">Add this URL to your authenticator app:</div>
            <code className="break-all">{enroll.otpauth_url}</code>
          </div>
          <div className="rounded border p-3 text-xs">
            <div className="font-medium">Recovery codes (save these somewhere safe):</div>
            <ul className="mt-1 grid grid-cols-2 gap-1">
              {enroll.recovery_codes.map((c) => (
                <li key={c}><code>{c}</code></li>
              ))}
            </ul>
          </div>
          <div className="space-y-2">
            <Label htmlFor="code">6-digit code from your app</Label>
            <Input id="code" inputMode="numeric" pattern="\d{6}" maxLength={6}
              value={code} onChange={(e) => setCode(e.target.value)} required />
          </div>
          <Button type="submit">Verify & enable</Button>
        </form>
      )}
    </div>
  );
}
