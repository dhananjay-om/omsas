import crypto from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';
import { PrismaClient, WebhookDelivery, WebhookEndpoint } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { CreateWebhookEndpointDto, UpdateWebhookEndpointDto } from './dto/index.js';

// ---- Output DTOs ----

export interface WebhookEndpointDto {
  id: string;
  tenant_id: string;
  store_id: string;
  url: string;
  events: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface WebhookDeliveryDto {
  id: string;
  webhook_endpoint_id: string;
  tenant_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  status: string;
  response_status: number | null;
  response_body: string | null;
  attempt_count: number;
  next_retry_at: string | null;
  delivered_at: string | null;
  created_at: string;
}

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ---- Endpoints ----

  async listEndpoints(tenantId: string, storeId: string): Promise<WebhookEndpointDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      const endpoints = await tx.webhookEndpoint.findMany({
        where: { tenant_id: tenantId, store_id: storeId },
        orderBy: { created_at: 'desc' },
      });

      return endpoints.map((ep) => this.toEndpointDto(ep));
    });
  }

  async createEndpoint(
    tenantId: string,
    storeId: string,
    dto: CreateWebhookEndpointDto,
  ): Promise<WebhookEndpointDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      const secret = dto.secret ?? crypto.randomBytes(16).toString('hex');

      const endpoint = await tx.webhookEndpoint.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          url: dto.url,
          events: dto.events,
          secret,
        },
      });

      this.logger.log({ endpointId: endpoint.id, storeId }, 'Webhook endpoint created');
      return this.toEndpointDto(endpoint);
    });
  }

  async updateEndpoint(
    tenantId: string,
    storeId: string,
    id: string,
    dto: UpdateWebhookEndpointDto,
  ): Promise<WebhookEndpointDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertEndpoint(tx, tenantId, storeId, id);

      const endpoint = await tx.webhookEndpoint.update({
        where: { id },
        data: {
          ...(dto.url !== undefined && { url: dto.url }),
          ...(dto.events !== undefined && { events: dto.events }),
          ...(dto.is_active !== undefined && { is_active: dto.is_active }),
        },
      });

      this.logger.log({ endpointId: id, patch: Object.keys(dto) }, 'Webhook endpoint updated');
      return this.toEndpointDto(endpoint);
    });
  }

  async deleteEndpoint(tenantId: string, storeId: string, id: string): Promise<void> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertEndpoint(tx, tenantId, storeId, id);

      await tx.webhookEndpoint.delete({ where: { id } });

      this.logger.log({ endpointId: id, storeId }, 'Webhook endpoint deleted');
    });
  }

  async findEndpoint(
    tenantId: string,
    storeId: string,
    id: string,
  ): Promise<WebhookEndpointDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const endpoint = await tx.webhookEndpoint.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
      });
      if (!endpoint) {
        throw new AppException('NOT_FOUND', 'Webhook endpoint not found');
      }
      return this.toEndpointDto(endpoint);
    });
  }

  // ---- Deliveries ----

  async listDeliveries(
    tenantId: string,
    storeId: string,
    endpointId: string,
  ): Promise<WebhookDeliveryDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertEndpoint(tx, tenantId, storeId, endpointId);

      const deliveries = await tx.webhookDelivery.findMany({
        where: { webhook_endpoint_id: endpointId, tenant_id: tenantId },
        orderBy: { created_at: 'desc' },
        take: 100,
      });

      return deliveries.map((d) => this.toDeliveryDto(d));
    });
  }

  // ---- Private helpers ----

  private async assertStore(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
  ): Promise<void> {
    const store = await tx.store.findFirst({
      where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      select: { id: true },
    });
    if (!store) {
      throw new AppException('NOT_FOUND', 'Store not found');
    }
  }

  private async assertEndpoint(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
    id: string,
  ): Promise<void> {
    const endpoint = await tx.webhookEndpoint.findFirst({
      where: { id, tenant_id: tenantId, store_id: storeId },
      select: { id: true },
    });
    if (!endpoint) {
      throw new AppException('NOT_FOUND', 'Webhook endpoint not found');
    }
  }

  private toEndpointDto(ep: WebhookEndpoint): WebhookEndpointDto {
    return {
      id: ep.id,
      tenant_id: ep.tenant_id,
      store_id: ep.store_id,
      url: ep.url,
      events: Array.isArray(ep.events) ? (ep.events as string[]) : [],
      is_active: ep.is_active,
      created_at: ep.created_at.toISOString(),
      updated_at: ep.updated_at.toISOString(),
    };
  }

  private toDeliveryDto(d: WebhookDelivery): WebhookDeliveryDto {
    return {
      id: d.id,
      webhook_endpoint_id: d.webhook_endpoint_id,
      tenant_id: d.tenant_id,
      event_type: d.event_type,
      payload: d.payload as Record<string, unknown>,
      status: d.status,
      response_status: d.response_status,
      response_body: d.response_body,
      attempt_count: d.attempt_count,
      next_retry_at: d.next_retry_at?.toISOString() ?? null,
      delivered_at: d.delivered_at?.toISOString() ?? null,
      created_at: d.created_at.toISOString(),
    };
  }
}
