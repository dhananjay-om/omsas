import Stripe from 'stripe';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type {
  IPaymentGateway,
  CreatePaymentIntentParams,
  CaptureResult,
} from './payment-gateway.interface.js';

@Injectable()
export class StripeGateway implements IPaymentGateway {
  readonly name = 'stripe';
  private readonly stripe: Stripe | null = null;
  private readonly log = new Logger(StripeGateway.name);

  constructor(private readonly config: ConfigService) {
    const key = config.get<string>('STRIPE_SECRET_KEY');
    if (key) {
      this.stripe = new Stripe(key, { apiVersion: '2026-06-24.dahlia' });
    } else {
      this.log.warn('STRIPE_SECRET_KEY not set — Stripe gateway disabled');
    }
  }

  private get client(): Stripe {
    if (!this.stripe) {
      throw new Error('Stripe not configured: STRIPE_SECRET_KEY is missing');
    }
    return this.stripe;
  }

  async createIntent(
    params: CreatePaymentIntentParams,
  ): Promise<CaptureResult & { clientSecret?: string }> {
    const intent = await this.client.paymentIntents.create(
      {
        amount: params.amount,
        currency: params.currency,
        capture_method: 'manual',
        metadata: {
          ...(params.metadata ?? {}),
          ...(params.orderId ? { order_id: params.orderId } : {}),
        },
      },
      params.idempotencyKey ? { idempotencyKey: params.idempotencyKey } : undefined,
    );

    return {
      gatewayPaymentId: intent.id,
      clientSecret: intent.client_secret ?? undefined,
      status: 'processing',
      gatewayResponse: intent as unknown as Record<string, unknown>,
    };
  }

  async captureIntent(gatewayPaymentId: string): Promise<CaptureResult> {
    const intent = await this.client.paymentIntents.capture(gatewayPaymentId);
    return {
      gatewayPaymentId: intent.id,
      status: intent.status === 'succeeded' ? 'succeeded' : 'failed',
      gatewayResponse: intent as unknown as Record<string, unknown>,
    };
  }

  async refundIntent(gatewayPaymentId: string, amount?: number): Promise<CaptureResult> {
    const refund = await this.client.refunds.create({
      payment_intent: gatewayPaymentId,
      ...(amount !== undefined ? { amount } : {}),
    });
    return {
      gatewayPaymentId,
      status: refund.status === 'succeeded' ? 'refunded' : 'processing',
      gatewayResponse: refund as unknown as Record<string, unknown>,
    };
  }

  async cancelIntent(gatewayPaymentId: string): Promise<CaptureResult> {
    const intent = await this.client.paymentIntents.cancel(gatewayPaymentId);
    return {
      gatewayPaymentId: intent.id,
      status: 'cancelled',
      gatewayResponse: intent as unknown as Record<string, unknown>,
    };
  }

  /**
   * Verify a Stripe webhook signature and parse the event.
   * Throws if the signature is invalid.
   */
  constructWebhookEvent(rawBody: Buffer, signature: string, secret: string): Stripe.Event {
    return this.client.webhooks.constructEvent(rawBody, signature, secret);
  }
}
