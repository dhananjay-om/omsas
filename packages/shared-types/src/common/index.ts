import { z } from 'zod';

export const UuidSchema = z.string().uuid();
export type Uuid = z.infer<typeof UuidSchema>;

export const EmailSchema = z.string().email().max(254);
export type Email = z.infer<typeof EmailSchema>;

export const PasswordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(200);
export type Password = z.infer<typeof PasswordSchema>;

export const PaginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  cursor: z.string().optional(),
});
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;

export const ApiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  field: z.string().optional(),
  trace_id: z.string().optional(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

export const ApiResponseMetaSchema = z.object({
  request_id: z.string(),
  took_ms: z.number().optional(),
  page: z
    .object({
      cursor_next: z.string().nullable(),
      cursor_prev: z.string().nullable(),
      has_more: z.boolean(),
      limit: z.number(),
    })
    .optional(),
});
export type ApiResponseMeta = z.infer<typeof ApiResponseMetaSchema>;

export interface ApiResponse<T> {
  data: T | null;
  meta?: ApiResponseMeta;
  errors: ApiError[] | null;
}
