import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';

import { PrismaService } from '../../infrastructure/prisma.service.js';

export interface WebhookDeliveryJobPayload {
  webhookEndpointId: string;
  tenantId: string;
  eventType: string;
  payload: Record<string, unknown>;
  /** Present on retries — references the existing WebhookDelivery record */
  deliveryId?: string;
}

export const WEBHOOK_DELIVERY_QUEUE = 'webhook-delivery';

@Injectable()
export class WebhookDeliveryService {
  private readonly logger = new Logger(WebhookDeliveryService.name);

  constructor(
    @InjectQueue(WEBHOOK_DELIVERY_QUEUE) private readonly queue: Queue<WebhookDeliveryJobPayload>,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Finds all active webhook endpoints for the given store that subscribe to
   * `eventType` and enqueues a delivery job for each one.
   */
  async dispatch(
    tenantId: string,
    storeId: string,
    eventType: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    const endpoints = await this.prisma.withTenantContext(tenantId, async (tx) => {
      return tx.webhookEndpoint.findMany({
        where: {
          tenant_id: tenantId,
          store_id: storeId,
          is_active: true,
        },
        select: { id: true, events: true },
      });
    });

    const matching = endpoints.filter((ep) => {
      const evts = Array.isArray(ep.events) ? (ep.events as string[]) : [];
      return evts.includes(eventType);
    });

    if (matching.length === 0) {
      return;
    }

    const jobs = matching.map((ep) => ({
      name: eventType,
      data: {
        webhookEndpointId: ep.id,
        tenantId,
        eventType,
        payload,
      } satisfies WebhookDeliveryJobPayload,
    }));

    await this.queue.addBulk(jobs);

    this.logger.log(
      { eventType, storeId, count: matching.length },
      'Webhook delivery jobs queued',
    );
  }

  /**
   * Enqueues a delivery job directly to a specific endpoint (used for test pings).
   * Does not filter by subscribed events.
   */
  async dispatchToEndpoint(
    tenantId: string,
    endpointId: string,
    eventType: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    await this.queue.add(eventType, {
      webhookEndpointId: endpointId,
      tenantId,
      eventType,
      payload,
    });

    this.logger.log({ endpointId, eventType }, 'Webhook test delivery queued');
  }
}
