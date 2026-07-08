import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';

export interface TenantContextValue {
  tenantId: string | null;
  userId: string | null;
  storeId: string | null;
  isSuperAdmin: boolean;
  requestId: string;
}

@Injectable()
export class TenantContext {
  private readonly als = new AsyncLocalStorage<TenantContextValue>();

  run<T>(value: TenantContextValue, fn: () => T): T {
    return this.als.run(value, fn);
  }

  current(): TenantContextValue | undefined {
    return this.als.getStore();
  }

  requireTenant(): string {
    const ctx = this.current();
    if (!ctx?.tenantId) throw new Error('Tenant context not set');
    return ctx.tenantId;
  }

  requireUser(): string {
    const ctx = this.current();
    if (!ctx?.userId) throw new Error('User context not set');
    return ctx.userId;
  }
}
