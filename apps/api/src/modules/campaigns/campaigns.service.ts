import { Injectable, Logger } from '@nestjs/common';
import { EmailCampaign, Prisma } from '@prisma/client';
import { PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { EmailService } from '../../infrastructure/email.service.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { CampaignStatus, CreateCampaignDto, ListCampaignsQueryDto, UpdateCampaignDto } from './dto/index.js';

// ---- Status constants ----

const STATUS = {
  DRAFT: 'draft' as CampaignStatus,
  SCHEDULED: 'scheduled' as CampaignStatus,
  SENDING: 'sending' as CampaignStatus,
  SENT: 'sent' as CampaignStatus,
  CANCELLED: 'cancelled' as CampaignStatus,
} as const;

// ---- Output DTOs ----

export interface CampaignDto {
  id: string;
  tenant_id: string;
  store_id: string;
  name: string;
  subject: string;
  body_html: string;
  status: string;
  recipient_filter: Record<string, unknown>;
  scheduled_at: string | null;
  sent_at: string | null;
  sent_count: number;
  created_at: string;
  updated_at: string;
}

export interface CampaignListResult {
  data: CampaignDto[];
  meta: { total: number; page: number; limit: number };
}

@Injectable()
export class CampaignsService {
  private readonly logger = new Logger(CampaignsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  async list(
    tenantId: string,
    storeId: string,
    query: ListCampaignsQueryDto,
  ): Promise<CampaignListResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      const page = query.page ?? 1;
      const limit = query.limit ?? 25;
      const skip = (page - 1) * limit;

      const where: Prisma.EmailCampaignWhereInput = {
        tenant_id: tenantId,
        store_id: storeId,
        ...(query.status !== undefined && { status: query.status }),
      };

      const [total, campaigns] = await Promise.all([
        tx.emailCampaign.count({ where }),
        tx.emailCampaign.findMany({
          where,
          skip,
          take: limit,
          orderBy: { created_at: 'desc' },
        }),
      ]);

      return {
        data: campaigns.map((c) => this.toDto(c)),
        meta: { total, page, limit },
      };
    });
  }

  async findOne(tenantId: string, storeId: string, id: string): Promise<CampaignDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const campaign = await tx.emailCampaign.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
      });

      if (!campaign) {
        throw new AppException('NOT_FOUND', 'Campaign not found');
      }

      return this.toDto(campaign);
    });
  }

  async create(
    tenantId: string,
    storeId: string,
    dto: CreateCampaignDto,
  ): Promise<CampaignDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      const scheduledAt =
        dto.scheduled_at !== undefined ? new Date(dto.scheduled_at) : null;
      const status: CampaignStatus =
        scheduledAt !== null ? STATUS.SCHEDULED : STATUS.DRAFT;

      const recipientFilter: Record<string, unknown> =
        dto.recipient_filter !== undefined ? dto.recipient_filter : { all: true };

      const campaign = await tx.emailCampaign.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          name: dto.name,
          subject: dto.subject,
          body_html: dto.body_html,
          status,
          recipient_filter: recipientFilter as Prisma.InputJsonObject,
          ...(scheduledAt !== null && { scheduled_at: scheduledAt }),
        },
      });

      this.logger.log({ campaignId: campaign.id, storeId, status }, 'Campaign created');
      return this.toDto(campaign);
    });
  }

  async update(
    tenantId: string,
    storeId: string,
    id: string,
    dto: UpdateCampaignDto,
  ): Promise<CampaignDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await this.assertCampaign(tx, tenantId, storeId, id);

      if (existing.status !== STATUS.DRAFT && existing.status !== STATUS.SCHEDULED) {
        throw new AppException(
          'VALIDATION_ERROR',
          `Cannot update a campaign with status '${existing.status}'`,
        );
      }

      // If a new scheduled_at is supplied, promote to 'scheduled'
      const statusPatch: Partial<{ status: CampaignStatus; scheduled_at: Date }> = {};
      if (dto.scheduled_at !== undefined) {
        statusPatch.status = STATUS.SCHEDULED;
        statusPatch.scheduled_at = new Date(dto.scheduled_at);
      }

      const campaign = await tx.emailCampaign.update({
        where: { id },
        data: {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.subject !== undefined && { subject: dto.subject }),
          ...(dto.body_html !== undefined && { body_html: dto.body_html }),
          ...(dto.recipient_filter !== undefined && {
            recipient_filter: dto.recipient_filter as Prisma.InputJsonObject,
          }),
          ...statusPatch,
        },
      });

      this.logger.log({ campaignId: id, patch: Object.keys(dto) }, 'Campaign updated');
      return this.toDto(campaign);
    });
  }

  async remove(tenantId: string, storeId: string, id: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await this.assertCampaign(tx, tenantId, storeId, id);

      if (existing.status === STATUS.SENT || existing.status === STATUS.SENDING) {
        throw new AppException(
          'VALIDATION_ERROR',
          `Cannot delete a campaign with status '${existing.status}'`,
        );
      }

      await tx.emailCampaign.delete({ where: { id } });
      this.logger.log({ campaignId: id }, 'Campaign deleted');
    });
  }

  async send(tenantId: string, storeId: string, id: string): Promise<CampaignDto> {
    // Step 1: Assert sendable and mark 'sending' atomically
    const campaign = await this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await this.assertCampaign(tx, tenantId, storeId, id);

      if (existing.status !== STATUS.DRAFT && existing.status !== STATUS.SCHEDULED) {
        throw new AppException(
          'VALIDATION_ERROR',
          `Cannot send a campaign with status '${existing.status}'`,
        );
      }

      return tx.emailCampaign.update({
        where: { id },
        data: { status: STATUS.SENDING },
      });
    });

    // Step 2: Determine recipients
    const filter = campaign.recipient_filter as Record<string, unknown>;
    const sendToAll = filter['all'] === true || Object.keys(filter).length === 0;

    let sentCount = 0;

    try {
      const customers = await this.prisma.withTenantContext(tenantId, async (tx) => {
        const where: Prisma.CustomerWhereInput = {
          tenant_id: tenantId,
          store_id: storeId,
          deleted_at: null,
          // When sendToAll is false, future filter logic would be added here.
          // For now both paths fetch all active customers for the store.
          ...(!sendToAll ? {} : {}),
        };
        return tx.customer.findMany({
          where,
          select: { email: true },
        });
      });

      // Step 3: Send emails synchronously
      for (const customer of customers) {
        try {
          await this.emailService.send({
            to: customer.email,
            subject: campaign.subject,
            text: campaign.name, // plain-text fallback
            html: campaign.body_html,
          });
          sentCount += 1;
        } catch (emailErr) {
          this.logger.warn(
            { campaignId: id, email: customer.email, err: emailErr },
            'Failed to deliver campaign email to recipient',
          );
        }
      }
    } catch (err) {
      this.logger.error({ campaignId: id, err }, 'Error while sending campaign emails');
    }

    // Step 4: Mark as 'sent' with final counts
    const finalCampaign = await this.prisma.withTenantContext(tenantId, async (tx) => {
      return tx.emailCampaign.update({
        where: { id },
        data: {
          status: STATUS.SENT,
          sent_at: new Date(),
          sent_count: sentCount,
        },
      });
    });

    this.logger.log({ campaignId: id, sentCount }, 'Campaign sent');
    return this.toDto(finalCampaign);
  }

  // ---- Private helpers ----

  private async assertStore(tx: PrismaClient, tenantId: string, storeId: string): Promise<void> {
    const store = await tx.store.findFirst({
      where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      select: { id: true },
    });
    if (!store) {
      throw new AppException('NOT_FOUND', 'Store not found');
    }
  }

  private async assertCampaign(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
    id: string,
  ): Promise<{ id: string; status: string }> {
    const campaign = await tx.emailCampaign.findFirst({
      where: { id, tenant_id: tenantId, store_id: storeId },
      select: { id: true, status: true },
    });
    if (!campaign) {
      throw new AppException('NOT_FOUND', 'Campaign not found');
    }
    return campaign;
  }

  private toDto(campaign: EmailCampaign): CampaignDto {
    return {
      id: campaign.id,
      tenant_id: campaign.tenant_id,
      store_id: campaign.store_id,
      name: campaign.name,
      subject: campaign.subject,
      body_html: campaign.body_html,
      status: campaign.status,
      recipient_filter: campaign.recipient_filter as Record<string, unknown>,
      scheduled_at: campaign.scheduled_at?.toISOString() ?? null,
      sent_at: campaign.sent_at?.toISOString() ?? null,
      sent_count: campaign.sent_count,
      created_at: campaign.created_at.toISOString(),
      updated_at: campaign.updated_at.toISOString(),
    };
  }
}
