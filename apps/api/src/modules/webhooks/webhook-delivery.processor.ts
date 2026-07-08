import crypto from 'node:crypto';

import { Logger } from '@nestjs/common';
import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job, Queue } from 'bullmq';

import { PrismaService } from '../../infrastructure/prisma.service.js';

import {
  WEBHOOK_DELIVERY_QUEUE,
  type WebhookDeliveryJobPayload,
} from './webhook-delivery.service.js';

/** Exponential backoff delays in ms: 30s, 60s, 120s, 240s, 480s */
const RETRY_BACKOFF_MS = (attemptCount: number): number =>
  Math.pow(2, attemptCount) * 30_000;

const MAX_ATTEMPTS = 5;

@Processor(WEBHOOK_DELIVERY_QUEUE)
export class WebhookDeliveryProcessor extends WorkerHost {
  private readonly logger = new Logger(WebhookDeliveryProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(WEBHOOK_DELIVERY_QUEUE)
    private readonly queue: Queue<WebhookDeliveryJobPayload>,
  ) {
    super();
  }

  async process(job: Job<WebhookDeliveryJobPayload>): Promise<void> {
    const { webhookEndpointId, tenantId, eventType, payload, deliveryId } = job.data;

    // 1. Load the endpoint (bypass RLS — processor has no user context)
    const endpoint = await this.prisma.withTenantContext(tenantId, async (tx) => {
      return tx.webhookEndpoint.findFirst({
        where: { id: webhookEndpointId, tenant_id: tenantId },
        select: { id: true, url: true, secret: true, is_active: true },
      });
    });

    if (!endpoint || !endpoint.is_active) {
      this.logger.warn(
        { webhookEndpointId, tenantId },
        'Webhook endpoint not found or inactive; dropping job',
      );
      return;
    }

    // 2. Resolve or create the delivery record
    let resolvedDeliveryId: string;

    if (deliveryId) {
      resolvedDeliveryId = deliveryId;
    } else {
      const delivery = await this.prisma.withTenantContext(tenantId, async (tx) => {
        return tx.webhookDelivery.create({
          data: {
            webhook_endpoint_id: webhookEndpointId,
            tenant_id: tenantId,
            event_type: eventType,
            payload: payload as object,
            status: 'pending',
          },
          select: { id: true },
        });
      });
      resolvedDeliveryId = delivery.id;
    }

    // 3. Build the request body and signature
    const body: Record<string, unknown> = {
      event_type: eventType,
      payload,
      delivered_at: new Date().toISOString(),
    };
    const bodyStr = JSON.stringify(body);
    const signature = crypto
      .createHmac('sha256', endpoint.secret)
      .update(bodyStr)
      .digest('hex');

    // 4. POST to the endpoint URL
    let responseStatus: number | null = null;
    let responseBody: string | null = null;
    let success = false;

    try {
      const response = await fetch(endpoint.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
          'X-Event-Type': eventType,
        },
        body: bodyStr,
        signal: AbortSignal.timeout(10_000),
      });

      responseStatus = response.status;
      responseBody = await response.text();
      success = response.ok; // 2xx
    } catch (err) {
      this.logger.warn(
        { deliveryId: resolvedDeliveryId, webhookEndpointId, err },
        'Webhook HTTP request failed',
      );
    }

    // 5. Update the delivery record
    if (success) {
      await this.prisma.withTenantContext(tenantId, async (tx) => {
        await tx.webhookDelivery.update({
          where: { id: resolvedDeliveryId },
          data: {
            status: 'success',
            response_status: responseStatus,
            response_body: responseBody,
            delivered_at: new Date(),
            attempt_count: { increment: 1 },
          },
        });
      });

      this.logger.log(
        { deliveryId: resolvedDeliveryId, eventType, url: endpoint.url },
        'Webhook delivered successfully',
      );
      return;
    }

    // 6. On failure — update record and optionally schedule a retry
    const updatedDelivery = await this.prisma.withTenantContext(tenantId, async (tx) => {
      return tx.webhookDelivery.update({
        where: { id: resolvedDeliveryId },
        data: {
          status: 'failed',
          response_status: responseStatus,
          response_body: responseBody,
          attempt_count: { increment: 1 },
        },
        select: { attempt_count: true },
      });
    });

    const attemptCount = updatedDelivery.attempt_count;

    if (attemptCount < MAX_ATTEMPTS) {
      const delayMs = RETRY_BACKOFF_MS(attemptCount);
      const nextRetryAt = new Date(Date.now() + delayMs);

      await this.prisma.withTenantContext(tenantId, async (tx) => {
        await tx.webhookDelivery.update({
          where: { id: resolvedDeliveryId },
          data: { next_retry_at: nextRetryAt },
        });
      });

      await this.queue.add(
        eventType,
        {
          webhookEndpointId,
          tenantId,
          eventType,
          payload,
          deliveryId: resolvedDeliveryId,
        },
        { delay: delayMs },
      );

      this.logger.warn(
        { deliveryId: resolvedDeliveryId, attemptCount, delayMs, nextRetryAt },
        'Webhook delivery failed; retry scheduled',
      );
    } else {
      this.logger.error(
        { deliveryId: resolvedDeliveryId, attemptCount },
        'Webhook delivery exhausted max attempts',
      );
    }
  }
}
