export interface ApiError {
  code: string;
  message: string;
  field?: string;
  trace_id?: string;
}

export interface PageMeta {
  cursor_next: string | null;
  cursor_prev: string | null;
  has_more: boolean;
  limit: number;
}

export interface ApiResponseMeta {
  request_id: string;
  took_ms?: number;
  page?: PageMeta;
}

export interface ApiResponse<T> {
  data: T | null;
  meta?: ApiResponseMeta;
  errors: ApiError[] | null;
}
