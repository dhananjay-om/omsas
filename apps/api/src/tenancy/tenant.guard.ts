import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

import { AppException } from '../common/app-exception.js';

import { TenantContext } from './tenant-context.js';

/**
 * Guards endpoints that require an active tenant in context.
 * Use AFTER JwtAuthGuard which is responsible for populating the context.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly ctx: TenantContext) {}

  canActivate(_ctx: ExecutionContext): boolean {
    const value = this.ctx.current();
    if (!value?.tenantId) {
      throw new AppException('FORBIDDEN', 'Tenant context required');
    }
    return true;
  }
}
