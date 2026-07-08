import { Injectable, Logger } from '@nestjs/common';
import type { PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';
import { JwtService } from '../auth/jwt.service.js';

import {
  AdminListTicketsQueryDto,
  AdminUpdateTicketDto,
  CreateTicketDto,
  ImpersonateDto,
  ListTicketsQueryDto,
  SupportTicketPriority,
  UpdateTicketDto,
} from './dto/index.js';

// ---- Output interfaces ----

export interface SupportTicketDto {
  id: string;
  tenant_id: string;
  subject: string;
  body: string;
  status: string;
  priority: string;
  created_at: string;
  updated_at: string;
}

export interface SupportTicketListResult {
  data: SupportTicketDto[];
  meta: { total: number; page: number; limit: number };
}

export interface ImpersonationResult {
  access_token: string;
  expires_at: string;
}

// ---- Internal type ----

type TicketRow = {
  id: string;
  tenant_id: string;
  subject: string;
  body: string;
  status: string;
  priority: string;
  created_at: Date;
  updated_at: Date;
};

@Injectable()
export class SupportService {
  private readonly logger = new Logger(SupportService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  // ---- Tenant-scoped endpoints ----

  async listTickets(
    tenantId: string,
    query: ListTicketsQueryDto,
  ): Promise<SupportTicketListResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const page = query.page ?? 1;
      const limit = query.limit ?? 25;
      const skip = (page - 1) * limit;

      const where = {
        tenant_id: tenantId,
        ...(query.status !== undefined && { status: query.status }),
      };

      const [total, tickets] = await Promise.all([
        tx.supportTicket.count({ where }),
        tx.supportTicket.findMany({
          where,
          skip,
          take: limit,
          orderBy: { created_at: 'desc' },
        }),
      ]);

      return {
        data: tickets.map((t) => this.toDto(t as TicketRow)),
        meta: { total, page, limit },
      };
    });
  }

  async createTicket(
    tenantId: string,
    dto: CreateTicketDto,
  ): Promise<SupportTicketDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const ticket = await tx.supportTicket.create({
        data: {
          tenant_id: tenantId,
          subject: dto.subject,
          body: dto.body,
          priority: dto.priority ?? SupportTicketPriority.medium,
          status: 'open',
        },
      });
      this.logger.log({ ticketId: ticket.id, tenantId }, 'Support ticket created');
      return this.toDto(ticket as TicketRow);
    });
  }

  async findTicket(tenantId: string, id: string): Promise<SupportTicketDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const ticket = await tx.supportTicket.findFirst({
        where: { id, tenant_id: tenantId },
      });
      if (!ticket) {
        throw new AppException('NOT_FOUND', 'Support ticket not found');
      }
      return this.toDto(ticket as TicketRow);
    });
  }

  async updateTicket(
    tenantId: string,
    id: string,
    dto: UpdateTicketDto,
  ): Promise<SupportTicketDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertTicketBelongsToTenant(tx, tenantId, id);
      const ticket = await tx.supportTicket.update({
        where: { id },
        data: {
          ...(dto.subject !== undefined && { subject: dto.subject }),
          ...(dto.body !== undefined && { body: dto.body }),
        },
      });
      this.logger.log({ ticketId: id, tenantId }, 'Support ticket updated');
      return this.toDto(ticket as TicketRow);
    });
  }

  // ---- Super-admin endpoints ----

  async adminListTickets(
    query: AdminListTicketsQueryDto,
  ): Promise<SupportTicketListResult> {
    return this.prisma.withTenantContext(null, async (tx) => {
      const page = query.page ?? 1;
      const limit = query.limit ?? 25;
      const skip = (page - 1) * limit;

      const where = {
        ...(query.status !== undefined && { status: query.status }),
        ...(query.tenant_id !== undefined && { tenant_id: query.tenant_id }),
      };

      const [total, tickets] = await Promise.all([
        tx.supportTicket.count({ where }),
        tx.supportTicket.findMany({
          where,
          skip,
          take: limit,
          orderBy: { created_at: 'desc' },
        }),
      ]);

      return {
        data: tickets.map((t) => this.toDto(t as TicketRow)),
        meta: { total, page, limit },
      };
    });
  }

  async adminUpdateTicket(
    id: string,
    dto: AdminUpdateTicketDto,
  ): Promise<SupportTicketDto> {
    return this.prisma.withTenantContext(null, async (tx) => {
      const existing = await tx.supportTicket.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Support ticket not found');
      }
      const ticket = await tx.supportTicket.update({
        where: { id },
        data: { status: dto.status },
      });
      this.logger.log(
        { ticketId: id, status: dto.status },
        'Admin updated support ticket status',
      );
      return this.toDto(ticket as TicketRow);
    });
  }

  async impersonate(dto: ImpersonateDto, actorId: string): Promise<ImpersonationResult> {
    return this.prisma.withTenantContext(null, async (tx) => {
      // 1. Verify tenant exists
      const tenant = await tx.tenant.findUnique({
        where: { id: dto.tenant_id },
        select: { id: true },
      });
      if (!tenant) {
        throw new AppException('NOT_FOUND', 'Tenant not found');
      }

      // 2. Verify user is a member of that tenant
      const membership = await tx.tenantMembership.findFirst({
        where: { tenant_id: dto.tenant_id, user_id: dto.user_id },
        select: { role: true },
      });
      if (!membership) {
        throw new AppException(
          'NOT_FOUND',
          'User is not a member of the specified tenant',
        );
      }

      // 3. Sign a short-lived impersonation token
      const { token, expiresAt } = this.jwtService.signImpersonationToken({
        sub: dto.user_id,
        tid: dto.tenant_id,
        sid: null,
        roles: [membership.role],
      });

      // 4. Write an audit log entry
      await tx.auditLog.create({
        data: {
          tenant_id: dto.tenant_id,
          actor_id: actorId,
          action: 'impersonate',
          resource: 'user',
          resource_id: dto.user_id,
          metadata: {
            impersonated_user_id: dto.user_id,
            tenant_id: dto.tenant_id,
          },
        },
      });

      this.logger.warn(
        { actorId, tenantId: dto.tenant_id, userId: dto.user_id },
        'Super-admin initiated impersonation session',
      );

      return { access_token: token, expires_at: expiresAt.toISOString() };
    });
  }

  // ---- Private helpers ----

  private async assertTicketBelongsToTenant(
    tx: PrismaClient,
    tenantId: string,
    id: string,
  ): Promise<void> {
    const ticket = await tx.supportTicket.findFirst({
      where: { id, tenant_id: tenantId },
      select: { id: true },
    });
    if (!ticket) {
      throw new AppException('NOT_FOUND', 'Support ticket not found');
    }
  }

  private toDto(ticket: TicketRow): SupportTicketDto {
    return {
      id: ticket.id,
      tenant_id: ticket.tenant_id,
      subject: ticket.subject,
      body: ticket.body,
      status: ticket.status,
      priority: ticket.priority,
      created_at: ticket.created_at.toISOString(),
      updated_at: ticket.updated_at.toISOString(),
    };
  }
}
