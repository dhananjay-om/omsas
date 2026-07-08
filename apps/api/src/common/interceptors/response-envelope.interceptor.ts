import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { randomUUID } from 'node:crypto';
import { Observable, map } from 'rxjs';

import type { ApiResponse } from '../types.js';

@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<unknown>> {
    const req = context.switchToHttp().getRequest<Request>();
    const requestId =
      (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
    const startedAt = Date.now();
    return next.handle().pipe(
      map((data: unknown) => {
        if (data && typeof data === 'object' && 'data' in data && 'errors' in data) {
          return data as ApiResponse<unknown>;
        }
        return {
          data: data ?? null,
          meta: { request_id: requestId, took_ms: Date.now() - startedAt },
          errors: null,
        };
      }),
    );
  }
}
