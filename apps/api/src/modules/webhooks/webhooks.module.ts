import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';

import { TenantGuard } from '../../tenancy/tenant.guard.js';
import { QueueModule } from '../../queue/queue.module.js';

import { WebhookDeliveryProcessor } from './webhook-delivery.processor.js';
import { WebhookDeliveryService, WEBHOOK_DELIVERY_QUEUE } from './webhook-delivery.service.js';
import { WebhooksController } from './webhooks.controller.js';
import { WebhooksService } from './webhooks.service.js';

@Module({
  imports: [
    QueueModule,
    BullModule.registerQueue({ name: WEBHOOK_DELIVERY_QUEUE }),
  ],
  controllers: [WebhooksController],
  providers: [
    WebhooksService,
    WebhookDeliveryService,
    WebhookDeliveryProcessor,
    TenantGuard,
  ],
  exports: [WebhookDeliveryService],
})
export class WebhooksModule {}
