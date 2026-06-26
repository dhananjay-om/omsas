import type {
  ApiResponse,
  AuthSessionUser,
  AuthTokens,
  ForgotPasswordRequest,
  LoginRequest,
  LoginResponse,
  MfaEnrollResponse,
  MfaVerifyRequest,
  RefreshTokenRequest,
  ResetPasswordRequest,
  SignupRequest,
  Store,
  Tenant,
  UpdateUserRequest,
  User,
  VerifyEmailRequest,
} from '@omsaas/shared-types';

import { OmsaasApiError } from './errors.js';

export interface OmsaasClientOptions {
  baseUrl: string;
  accessToken?: string | (() => string | undefined);
  storeId?: string;
  fetch?: typeof fetch;
}

export interface RequestOptions {
  signal?: AbortSignal;
  idempotencyKey?: string;
  headers?: Record<string, string>;
}

export class OmsaasClient {
  private readonly baseUrl: string;
  private readonly tokenProvider: () => string | undefined;
  private readonly storeId: string | undefined;
  private readonly fetchImpl: typeof fetch;

  constructor(opts: OmsaasClientOptions) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, '');
    this.storeId = opts.storeId;
    this.fetchImpl = opts.fetch ?? globalThis.fetch.bind(globalThis);
    this.tokenProvider =
      typeof opts.accessToken === 'function'
        ? opts.accessToken
        : () => (typeof opts.accessToken === 'string' ? opts.accessToken : undefined);
  }

  // ---- Auth ----
  signup(body: SignupRequest, opts?: RequestOptions) {
    return this.request<{ user: AuthSessionUser; tokens: AuthTokens }>('POST', '/api/v1/auth/signup', body, opts);
  }

  login(body: LoginRequest, opts?: RequestOptions) {
    return this.request<LoginResponse>('POST', '/api/v1/auth/login', body, opts);
  }

  verifyEmail(body: VerifyEmailRequest, opts?: RequestOptions) {
    return this.request<{ verified: true }>('POST', '/api/v1/auth/verify-email', body, opts);
  }

  forgotPassword(body: ForgotPasswordRequest, opts?: RequestOptions) {
    return this.request<{ sent: true }>('POST', '/api/v1/auth/forgot-password', body, opts);
  }

  resetPassword(body: ResetPasswordRequest, opts?: RequestOptions) {
    return this.request<{ reset: true }>('POST', '/api/v1/auth/reset-password', body, opts);
  }

  refresh(body: RefreshTokenRequest, opts?: RequestOptions) {
    return this.request<AuthTokens>('POST', '/api/v1/auth/refresh', body, opts);
  }

  mfaEnroll(opts?: RequestOptions) {
    return this.request<MfaEnrollResponse>('POST', '/api/v1/auth/mfa/enroll', undefined, opts);
  }

  mfaVerify(body: MfaVerifyRequest, opts?: RequestOptions) {
    return this.request<{ enabled: true }>('POST', '/api/v1/auth/mfa/verify', body, opts);
  }

  // ---- Me ----
  me(opts?: RequestOptions) {
    return this.request<User>('GET', '/api/v1/me', undefined, opts);
  }

  updateMe(body: UpdateUserRequest, opts?: RequestOptions) {
    return this.request<User>('PATCH', '/api/v1/me', body, opts);
  }

  // ---- Tenants & Stores ----
  listMyTenants(opts?: RequestOptions) {
    return this.request<Tenant[]>('GET', '/api/v1/tenants', undefined, opts);
  }

  listStores(opts?: RequestOptions) {
    return this.request<Store[]>('GET', '/api/v1/stores', undefined, opts);
  }

  // ---- Core ----
  private async request<T>(
    method: string,
    path: string,
    body: unknown,
    opts: RequestOptions = {},
  ): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...opts.headers,
    };
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const token = this.tokenProvider();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (this.storeId) headers['X-Store-Id'] = this.storeId;
    if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey;

    const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: opts.signal,
    });

    const json = (await res.json().catch(() => null)) as ApiResponse<T> | null;

    if (!res.ok || (json && json.errors && json.errors.length > 0)) {
      throw new OmsaasApiError(res.status, json?.errors ?? [{ code: 'UNKNOWN', message: res.statusText }], json?.meta?.request_id);
    }

    if (!json) {
      throw new OmsaasApiError(res.status, [{ code: 'INVALID_RESPONSE', message: 'Empty or invalid JSON' }]);
    }

    return json.data as T;
  }
}
