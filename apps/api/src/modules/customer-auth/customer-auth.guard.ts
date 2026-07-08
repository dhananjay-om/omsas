import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';

import { AppException } from '../../common/app-exception.js';
import { JwtService } from '../auth/jwt.service.js';

@Injectable()
export class CustomerJwtGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const authHeader = req.headers['authorization'] as string | undefined;
    const token = authHeader?.replace('Bearer ', '').trim();

    if (!token) {
      throw new AppException('AUTH_REQUIRED', 'Customer authentication required');
    }

    const payload = this.jwtService.verifyAccessToken(token);

    if (!payload.roles.includes('customer')) {
      throw new AppException('FORBIDDEN', 'Customer token required');
    }

    if (!payload.tid || !payload.sid) {
      throw new AppException('TOKEN_INVALID', 'Token is missing required context claims');
    }

    req.customer = {
      customerId: payload.sub,
      tenantId: payload.tid,
      storeId: payload.sid,
    };
    return true;
  }
}
