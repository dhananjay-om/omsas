import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { CreateWebhookEndpointDto, UpdateWebhookEndpointDto } from './dto/index.js';
import { WebhookDeliveryService } from './webhook-delivery.service.js';
import { WebhooksService } from './webhooks.service.js';

@ApiTags('webhooks')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/webhooks', version: '1' })
export class WebhooksController {
  constructor(
    private readonly webhooksService: WebhooksService,
    private readonly webhookDeliveryService: WebhookDeliveryService,
    private readonly ctx: TenantContext,
  ) {}

  // ---- Endpoint CRUD ----

  @Get()
  @ApiOperation({ summary: 'List webhook endpoints for a store' })
  listEndpoints(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.webhooksService.listEndpoints(tenantId, storeId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a webhook endpoint' })
  createEndpoint(
    @Param('storeId') storeId: string,
    @Body() body: CreateWebhookEndpointDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.webhooksService.createEndpoint(tenantId, storeId, body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a webhook endpoint (url, events, is_active)' })
  updateEndpoint(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdateWebhookEndpointDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.webhooksService.updateEndpoint(tenantId, storeId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a webhook endpoint' })
  async deleteEndpoint(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
  ): Promise<void> {
    const tenantId = this.ctx.requireTenant();
    await this.webhooksService.deleteEndpoint(tenantId, storeId, id);
  }

  // ---- Deliveries ----

  @Get(':id/deliveries')
  @ApiOperation({ summary: 'List recent deliveries (last 100) for a webhook endpoint' })
  listDeliveries(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.webhooksService.listDeliveries(tenantId, storeId, id);
  }

  @Post(':id/test')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Send a test ping delivery to a webhook endpoint' })
  async testDelivery(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
  ): Promise<{ queued: boolean }> {
    const tenantId = this.ctx.requireTenant();

    // Assert the endpoint belongs to this store (throws NOT_FOUND if not)
    await this.webhooksService.findEndpoint(tenantId, storeId, id);

    await this.webhookDeliveryService.dispatchToEndpoint(tenantId, id, 'ping', {
      event: 'ping',
      timestamp: new Date().toISOString(),
    });

    return { queued: true };
  }
}
