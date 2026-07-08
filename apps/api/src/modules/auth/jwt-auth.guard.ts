import { CanActivate, ExecutionContext, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { Request } from 'express';

import { AppException } from '../../common/app-exception.js';
import { TenantContext } from '../../tenancy/tenant-context.js';

import { JwtService } from './jwt.service.js';

export const IS_PUBLIC = 'jwt:public';
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC, true);

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly tenantContext: TenantContext,
  ) {}

  canActivate(execCtx: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, [
      execCtx.getHandler(),
      execCtx.getClass(),
    ]);
    if (isPublic) return true;

    const req =
      execCtx.getType<string>() === 'graphql'
        ? GqlExecutionContext.create(execCtx).getContext<{ req: Request }>().req
        : execCtx.switchToHttp().getRequest<Request>();
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) {
      throw new AppException('AUTH_REQUIRED', 'Missing bearer token');
    }
    const token = auth.slice('Bearer '.length).trim();
    const payload = this.jwt.verifyAccessToken(token);

    req.userId = payload.sub;
    req.tenantId = payload.tid;
    req.storeId = payload.sid ?? (req.headers['x-store-id'] as string | undefined) ?? null;

    const existing = this.tenantContext.current();
    if (existing) {
      existing.userId = payload.sub;
      existing.tenantId = payload.tid;
      existing.storeId = req.storeId;
    }
    return true;
  }
}
