import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

import { TenantContext } from './tenant-context.js';

declare module 'express-serve-static-core' {
  interface Request {
    tenantId?: string | null;
    userId?: string | null;
    storeId?: string | null;
    isSuperAdmin?: boolean;
    requestId?: string;
  }
}

/**
 * Establishes a TenantContext for every request. The values themselves are
 * populated by JwtAuthGuard (user/tenant) and the optional X-Store-Id header.
 * This middleware just guarantees an ALS scope exists for the request.
 */
@Injectable()
export class TenantResolverMiddleware implements NestMiddleware {
  constructor(private readonly ctx: TenantContext) {}

  use(req: Request, _res: Response, next: NextFunction): void {
    const requestId =
      (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
    req.requestId = requestId;

    const storeId = (req.headers['x-store-id'] as string | undefined) ?? null;

    this.ctx.run(
      {
        tenantId: null,
        userId: null,
        storeId,
        isSuperAdmin: false,
        requestId,
      },
      () => next(),
    );
  }
}
