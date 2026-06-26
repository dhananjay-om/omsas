import { AppException } from './app-exception.js';

describe('AppException', () => {
  it('maps codes to HTTP statuses correctly', () => {
    expect(new AppException('VALIDATION_ERROR', 'bad').getStatus()).toBe(400);
    expect(new AppException('AUTH_REQUIRED', 'no').getStatus()).toBe(401);
    expect(new AppException('FORBIDDEN', 'no').getStatus()).toBe(403);
    expect(new AppException('NOT_FOUND', 'no').getStatus()).toBe(404);
    expect(new AppException('CONFLICT', 'no').getStatus()).toBe(409);
    expect(new AppException('UNPROCESSABLE', 'no').getStatus()).toBe(422);
    expect(new AppException('RATE_LIMITED', 'no').getStatus()).toBe(429);
    expect(new AppException('INTERNAL_ERROR', 'no').getStatus()).toBe(500);
  });

  it('attaches the field hint', () => {
    const ex = new AppException('VALIDATION_ERROR', 'bad', { field: 'email' });
    const body = ex.getResponse() as { code: string; message: string; field?: string };
    expect(body).toEqual({ code: 'VALIDATION_ERROR', message: 'bad', field: 'email' });
  });
});
