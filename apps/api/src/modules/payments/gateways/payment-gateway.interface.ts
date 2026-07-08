export interface CreatePaymentIntentParams {
  /** Amount in smallest currency unit (e.g. cents for USD). */
  amount: number;
  currency: string;
  orderId?: string;
  metadata?: Record<string, string>;
  idempotencyKey?: string;
}

export interface CaptureResult {
  gatewayPaymentId: string;
  /** 'cancelled' and 'refunded' are valid terminal states for cancel/refund operations. */
  status: 'succeeded' | 'failed' | 'processing' | 'cancelled' | 'refunded';
  gatewayResponse: Record<string, unknown>;
}

export interface IPaymentGateway {
  readonly name: string;
  createIntent(params: CreatePaymentIntentParams): Promise<CaptureResult & { clientSecret?: string }>;
  captureIntent(gatewayPaymentId: string): Promise<CaptureResult>;
  refundIntent(gatewayPaymentId: string, amount?: number): Promise<CaptureResult>;
  cancelIntent(gatewayPaymentId: string): Promise<CaptureResult>;
}
