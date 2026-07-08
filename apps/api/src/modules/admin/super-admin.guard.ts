import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';

import { AppException } from '../../common/app-exception.js';

/**
 * Guards routes that require the 'super_admin' role.
 *
 * JwtAuthGuard (global) already verified the token signature and expiry.
 * This guard only inspects the roles claim from the already-validated payload
 * by base64url-decoding the middle JWT segment — no re-verification needed.
 */
@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<Request>();
    const auth = req.headers.authorization ?? '';

    if (!auth.startsWith('Bearer ')) {
      throw new AppException('FORBIDDEN', 'Super-admin access required');
    }

    const parts = auth.slice(7).split('.');
    if (parts.length !== 3) {
      throw new AppException('FORBIDDEN', 'Super-admin access required');
    }

    let roles: string[] = [];
    try {
      const raw = Buffer.from(parts[1]!, 'base64url').toString('utf8');
      const payload = JSON.parse(raw) as { roles?: string[] };
      roles = payload.roles ?? [];
    } catch {
      // Malformed payload — deny access
    }

    if (!roles.includes('super_admin')) {
      throw new AppException('FORBIDDEN', 'Super-admin access required');
    }

    return true;
  }
}
