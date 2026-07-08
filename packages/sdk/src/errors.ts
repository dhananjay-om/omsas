import type { ApiError } from '@omsaas/shared-types';

export class OmsaasApiError extends Error {
  readonly status: number;
  readonly errors: ApiError[];
  readonly requestId: string | undefined;

  constructor(status: number, errors: ApiError[], requestId?: string) {
    const first = errors[0];
    super(first ? `${first.code}: ${first.message}` : `HTTP ${status}`);
    this.name = 'OmsaasApiError';
    this.status = status;
    this.errors = errors;
    this.requestId = requestId;
  }
}
