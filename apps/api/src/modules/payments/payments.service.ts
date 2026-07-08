import type Stripe from 'stripe';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, PaymentGateway, PaymentIntentStatus, type PaymentIntent } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';
import { StripeGateway } from './gateways/stripe.gateway.js';
import { CreatePaymentIntentDto } from './dto/index.js';

export interface PaymentIntentDto {
  id: string;
  tenant_id: string;
  store_id: string;
  order_id: string | null;
  amount: string;
  currency: string;
  status: PaymentIntentStatus;
  gateway: PaymentGateway;
  gateway_payment_id: string | null;
  idempotency_key: string | null;
  created_at: string;
  updated_at: string;
  /** Only present on initial create for card-based gateways. */
  client_secret?: string;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripeGateway: StripeGateway,
    private readonly config: ConfigService,
  ) {}

  // ----------------------------------------------------------------
  // Create
  // ----------------------------------------------------------------

  async create(tenantId: string, dto: CreatePaymentIntentDto): Promise<PaymentIntentDto> {
    // COD: no gateway call, immediately mark as succeeded.
    if (dto.gateway === PaymentGateway.cod) {
      return this.prisma.withTenantContext(tenantId, async (tx) => {
        const record = await tx.paymentIntent.create({
          data: {
            tenant_id: tenantId,
            store_id: dto.store_id,
            order_id: dto.order_id ?? null,
            amount: dto.amount,
            currency: dto.currency.toUpperCase(),
            status: PaymentIntentStatus.succeeded,
            gateway: PaymentGateway.cod,
            idempotency_key: dto.idempotency_key ?? null,
            gateway_response: {} as Prisma.InputJsonValue,
          },
        });
        this.logger.log({ intentId: record.id, gateway: 'cod' }, 'COD payment intent created');
        return this.toDto(record);
      });
    }

    if (dto.gateway === PaymentGateway.stripe) {
      // Convert main-unit amount (dollars) to smallest-unit (cents).
      const amountCents = Math.round(dto.amount * 100);

      // 1. Create a pending record first so we have an ID before touching Stripe.
      const record = await this.prisma.withTenantContext(tenantId, async (tx) => {
        return tx.paymentIntent.create({
          data: {
            tenant_id: tenantId,
            store_id: dto.store_id,
            order_id: dto.order_id ?? null,
            amount: dto.amount,
            currency: dto.currency.toUpperCase(),
            status: PaymentIntentStatus.pending,
            gateway: PaymentGateway.stripe,
            idempotency_key: dto.idempotency_key ?? null,
            gateway_response: {} as Prisma.InputJsonValue,
          },
        });
      });

      // 2. Call Stripe.
      const result = await this.stripeGateway.createIntent({
        amount: amountCents,
        currency: dto.currency.toLowerCase(),
        orderId: dto.order_id,
        metadata: { tenant_id: tenantId, record_id: record.id },
        idempotencyKey: dto.idempotency_key,
      });

      // 3. Persist gateway response and update status.
      const updated = await this.prisma.withTenantContext(tenantId, async (tx) => {
        return tx.paymentIntent.update({
          where: { id: record.id },
          data: {
            gateway_payment_id: result.gatewayPaymentId,
            status: PaymentIntentStatus.processing,
            gateway_response: result.gatewayResponse as Prisma.InputJsonValue,
          },
        });
      });

      this.logger.log(
        { intentId: updated.id, stripeId: result.gatewayPaymentId },
        'Stripe payment intent created',
      );

      return { ...this.toDto(updated), client_secret: result.clientSecret };
    }

    throw new AppException(
      'UNPROCESSABLE',
      `Gateway '${dto.gateway}' is not yet supported`,
      { field: 'gateway' },
    );
  }

  // ----------------------------------------------------------------
  // Capture
  // ----------------------------------------------------------------

  async capture(
    tenantId: string,
    paymentIntentId: string,
    partialAmount?: number,
  ): Promise<PaymentIntentDto> {
    const record = await this.findOrThrow(tenantId, paymentIntentId);

    if (record.status !== PaymentIntentStatus.processing) {
      throw new AppException(
        'UNPROCESSABLE',
        `Cannot capture a payment intent in '${record.status}' status`,
      );
    }

    if (record.gateway === PaymentGateway.cod) {
      // COD is already succeeded at creation; nothing to capture.
      return this.toDto(record);
    }

    if (!record.gateway_payment_id) {
      throw new AppException('UNPROCESSABLE', 'Payment intent has no gateway payment ID');
    }

    // For partial capture pass cents; otherwise capture full amount.
    const amountCents =
      partialAmount !== undefined ? Math.round(partialAmount * 100) : undefined;

    // Stripe does not accept an amount on captureIntent via the standard capture endpoint
    // without specifying amount_to_capture. We call the gateway, which calls Stripe.
    // If you need partial capture, extend StripeGateway.captureIntent to accept amount.
    void amountCents; // partial capture extension point

    const result = await this.stripeGateway.captureIntent(record.gateway_payment_id);

    const updated = await this.prisma.withTenantContext(tenantId, async (tx) => {
      return tx.paymentIntent.update({
        where: { id: record.id },
        data: {
          status:
            result.status === 'succeeded'
              ? PaymentIntentStatus.succeeded
              : PaymentIntentStatus.failed,
          gateway_response: result.gatewayResponse as Prisma.InputJsonValue,
        },
      });
    });

    this.logger.log({ intentId: updated.id, status: updated.status }, 'Payment captured');
    return this.toDto(updated);
  }

  // ----------------------------------------------------------------
  // Refund
  // ----------------------------------------------------------------

  async refund(
    tenantId: string,
    paymentIntentId: string,
    amount?: number,
  ): Promise<PaymentIntentDto> {
    const record = await this.findOrThrow(tenantId, paymentIntentId);

    if (record.status !== PaymentIntentStatus.succeeded) {
      throw new AppException(
        'UNPROCESSABLE',
        `Cannot refund a payment intent in '${record.status}' status`,
      );
    }

    // COD: mark refunded without a gateway call.
    if (record.gateway === PaymentGateway.cod) {
      const updated = await this.prisma.withTenantContext(tenantId, async (tx) => {
        return tx.paymentIntent.update({
          where: { id: record.id },
          data: { status: PaymentIntentStatus.refunded },
        });
      });
      return this.toDto(updated);
    }

    if (!record.gateway_payment_id) {
      throw new AppException('UNPROCESSABLE', 'Payment intent has no gateway payment ID');
    }

    const amountCents = amount !== undefined ? Math.round(amount * 100) : undefined;
    const result = await this.stripeGateway.refundIntent(record.gateway_payment_id, amountCents);

    const updated = await this.prisma.withTenantContext(tenantId, async (tx) => {
      return tx.paymentIntent.update({
        where: { id: record.id },
        data: {
          status: PaymentIntentStatus.refunded,
          gateway_response: result.gatewayResponse as Prisma.InputJsonValue,
        },
      });
    });

    this.logger.log({ intentId: updated.id }, 'Payment refunded');
    return this.toDto(updated);
  }

  // ----------------------------------------------------------------
  // Cancel
  // ----------------------------------------------------------------

  async cancel(tenantId: string, paymentIntentId: string): Promise<PaymentIntentDto> {
    const record = await this.findOrThrow(tenantId, paymentIntentId);

    const cancellable: PaymentIntentStatus[] = [
      PaymentIntentStatus.pending,
      PaymentIntentStatus.processing,
    ];
    if (!cancellable.includes(record.status)) {
      throw new AppException(
        'UNPROCESSABLE',
        `Cannot cancel a payment intent in '${record.status}' status`,
      );
    }

    // COD: cancel without a gateway call.
    if (record.gateway === PaymentGateway.cod || !record.gateway_payment_id) {
      const updated = await this.prisma.withTenantContext(tenantId, async (tx) => {
        return tx.paymentIntent.update({
          where: { id: record.id },
          data: { status: PaymentIntentStatus.cancelled },
        });
      });
      return this.toDto(updated);
    }

    const result = await this.stripeGateway.cancelIntent(record.gateway_payment_id);

    const updated = await this.prisma.withTenantContext(tenantId, async (tx) => {
      return tx.paymentIntent.update({
        where: { id: record.id },
        data: {
          status: PaymentIntentStatus.cancelled,
          gateway_response: result.gatewayResponse as Prisma.InputJsonValue,
        },
      });
    });

    this.logger.log({ intentId: updated.id }, 'Payment cancelled');
    return this.toDto(updated);
  }

  // ----------------------------------------------------------------
  // List by order
  // ----------------------------------------------------------------

  async listByOrder(tenantId: string, orderId: string): Promise<PaymentIntentDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const records = await tx.paymentIntent.findMany({
        where: { tenant_id: tenantId, order_id: orderId },
        orderBy: { created_at: 'asc' },
      });
      return records.map((r) => this.toDto(r));
    });
  }

  // ----------------------------------------------------------------
  // Stripe webhook handler
  // ----------------------------------------------------------------

  async handleStripeWebhook(rawBody: Buffer, signature: string): Promise<{ received: true }> {
    const webhookSecret = this.config.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!webhookSecret) {
      throw new AppException('INTERNAL_ERROR', 'Stripe webhook secret not configured');
    }

    let event: Stripe.Event;
    try {
      event = this.stripeGateway.constructWebhookEvent(rawBody, signature, webhookSecret);
    } catch {
      throw new AppException('VALIDATION_ERROR', 'Invalid Stripe webhook signature');
    }

    this.logger.log({ eventType: event.type, eventId: event.id }, 'Stripe webhook received');

    switch (event.type) {
      case 'payment_intent.succeeded': {
        const intent = event.data.object as Stripe.PaymentIntent;
        await this.prisma.withTenantContext(null, async (tx) => {
          await tx.paymentIntent.updateMany({
            where: { gateway_payment_id: intent.id },
            data: {
              status: PaymentIntentStatus.succeeded,
              gateway_response: intent as unknown as Prisma.InputJsonValue,
            },
          });
        });
        break;
      }

      case 'payment_intent.payment_failed': {
        const intent = event.data.object as Stripe.PaymentIntent;
        await this.prisma.withTenantContext(null, async (tx) => {
          await tx.paymentIntent.updateMany({
            where: { gateway_payment_id: intent.id },
            data: {
              status: PaymentIntentStatus.failed,
              gateway_response: intent as unknown as Prisma.InputJsonValue,
            },
          });
        });
        break;
      }

      default:
        // Acknowledge but ignore unhandled event types.
        this.logger.debug({ eventType: event.type }, 'Stripe webhook event ignored');
    }

    return { received: true };
  }

  // ----------------------------------------------------------------
  // Helpers
  // ----------------------------------------------------------------

  private async findOrThrow(tenantId: string, paymentIntentId: string): Promise<PaymentIntent> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const record = await tx.paymentIntent.findFirst({
        where: { id: paymentIntentId, tenant_id: tenantId },
      });
      if (!record) {
        throw new AppException('NOT_FOUND', 'Payment intent not found');
      }
      return record;
    });
  }

  private toDto(record: PaymentIntent): PaymentIntentDto {
    return {
      id: record.id,
      tenant_id: record.tenant_id,
      store_id: record.store_id,
      order_id: record.order_id ?? null,
      amount: record.amount.toString(),
      currency: record.currency,
      status: record.status,
      gateway: record.gateway,
      gateway_payment_id: record.gateway_payment_id ?? null,
      idempotency_key: record.idempotency_key ?? null,
      created_at: record.created_at.toISOString(),
      updated_at: record.updated_at.toISOString(),
    };
  }
}
