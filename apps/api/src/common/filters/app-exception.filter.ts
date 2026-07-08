import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { AppException } from '../app-exception.js';
import type { ApiResponse } from '../types.js';

@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AppExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    const requestId = (req.headers['x-request-id'] as string | undefined) ?? '';

    if (exception instanceof AppException) {
      const body = exception.getResponse() as { code: string; message: string; field?: string };
      this.send(res, exception.getStatus(), {
        data: null,
        errors: [{ ...body, trace_id: requestId }],
      });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const errors = this.normalizeNestError(body);
      this.send(res, status, {
        data: null,
        errors: errors.map((e) => ({ ...e, trace_id: requestId })),
      });
      return;
    }

    const err = exception instanceof Error ? exception : new Error(String(exception));
    this.logger.error({ err: { message: err.message, stack: err.stack, name: err.name } }, 'Unhandled exception');
    this.send(res, HttpStatus.INTERNAL_SERVER_ERROR, {
      data: null,
      errors: [{ code: 'INTERNAL_ERROR', message: 'Internal server error', trace_id: requestId }],
    });
  }

  private normalizeNestError(body: unknown): Array<{ code: string; message: string; field?: string }> {
    if (typeof body === 'string') return [{ code: 'ERROR', message: body }];
    if (body && typeof body === 'object') {
      const obj = body as { code?: string; message?: string | string[]; error?: string };
      const messages = Array.isArray(obj.message) ? obj.message : [obj.message ?? obj.error ?? 'Error'];
      return messages.map((m) => ({ code: obj.code ?? 'VALIDATION_ERROR', message: String(m) }));
    }
    return [{ code: 'ERROR', message: 'Unknown error' }];
  }

  private send(res: Response, status: number, body: ApiResponse<null>): void {
    res.status(status).json(body);
  }
}
