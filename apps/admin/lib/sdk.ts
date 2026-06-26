import { OmsaasClient } from '@omsaas/sdk';

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';

export function browserSdk(token?: string): OmsaasClient {
  return new OmsaasClient({ baseUrl, accessToken: token });
}

export const TOKEN_STORAGE_KEY = 'omsaas.access_token';
export const REFRESH_STORAGE_KEY = 'omsaas.refresh_token';

export function readAccessToken(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY) ?? undefined;
}

export function persistTokens(tokens: { access_token: string; refresh_token: string }): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, tokens.access_token);
  window.localStorage.setItem(REFRESH_STORAGE_KEY, tokens.refresh_token);
}

export function clearTokens(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(REFRESH_STORAGE_KEY);
}
