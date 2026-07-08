import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';

import { AppException } from '../../common/app-exception.js';
import type { AppEnv } from '../../config/env.js';
import { EmailService } from '../../infrastructure/email.service.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import type { CreateInvitationDto } from './dto/index.js';

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1_000; // 7 days

@Injectable()
export class InvitationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly config: ConfigService<AppEnv, true>,
  ) {}

  async invite(tenantId: string, inviterId: string, dto: CreateInvitationDto) {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      // 1. If the invited email belongs to an existing user, verify they are not already a member
      const invitedUser = await tx.user.findFirst({
        where: { email: dto.email, deleted_at: null },
        select: { id: true },
      });

      if (invitedUser) {
        const existingMembership = await tx.tenantMembership.findUnique({
          where: {
            tenant_id_user_id: { tenant_id: tenantId, user_id: invitedUser.id },
          },
        });
        if (existingMembership) {
          throw new AppException('CONFLICT', 'User is already a member of this tenant');
        }
      }

      // 2. Generate a random token and its SHA-256 hash
      const rawToken = randomBytes(32).toString('hex');
      const tokenHash = createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);

      // 3. Upsert — overwrite token + expiry if a pending invitation already exists
      const invitation = await tx.teamInvitation.upsert({
        where: { tenant_id_email: { tenant_id: tenantId, email: dto.email } },
        create: {
          tenant_id: tenantId,
          email: dto.email,
          role: dto.role,
          invited_by: inviterId,
          token_hash: tokenHash,
          expires_at: expiresAt,
        },
        update: {
          role: dto.role,
          invited_by: inviterId,
          token_hash: tokenHash,
          expires_at: expiresAt,
          accepted_at: null,
        },
      });

      // 4. Load tenant name + inviter details for the email body
      const [tenant, inviter] = await Promise.all([
        tx.tenant.findUniqueOrThrow({ where: { id: tenantId } }),
        tx.user.findUniqueOrThrow({
          where: { id: inviterId },
          select: { full_name: true, email: true },
        }),
      ]);

      // 5. Send invitation email
      const adminBaseUrl = this.config.get('ADMIN_BASE_URL', { infer: true });
      const inviteLink = `${adminBaseUrl}/invitations/accept?token=${rawToken}`;
      const roleLabel = dto.role.replace(/_/g, ' ');

      await this.email.send({
        to: dto.email,
        subject: `You've been invited to join ${tenant.name}`,
        text: [
          `${inviter.full_name} (${inviter.email}) has invited you to join ${tenant.name} as ${roleLabel}.`,
          '',
          'Accept your invitation by clicking the link below:',
          inviteLink,
          '',
          'This invitation expires in 7 days.',
        ].join('\n'),
        html: [
          `<p><strong>${inviter.full_name}</strong> (${inviter.email}) has invited you to join`,
          `<strong>${tenant.name}</strong> as <strong>${roleLabel}</strong>.</p>`,
          `<p><a href="${inviteLink}">Accept invitation</a></p>`,
          `<p>This invitation expires in 7 days.</p>`,
        ].join('\n'),
      });

      // 6. Return the record — token_hash must never leave the service
      const { token_hash: _omit, ...safeInvitation } = invitation;
      return safeInvitation;
    });
  }

  async listPending(tenantId: string) {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const invitations = await tx.teamInvitation.findMany({
        where: {
          tenant_id: tenantId,
          accepted_at: null,
          expires_at: { gt: new Date() },
        },
        orderBy: { created_at: 'desc' },
        include: {
          inviter: {
            select: { id: true, full_name: true, email: true },
          },
        },
      });

      return invitations.map(({ token_hash: _omit, ...inv }) => inv);
    });
  }

  async accept(rawToken: string) {
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');

    // Find by hash without the expiry filter so we can distinguish
    // "invalid/already-accepted" from "expired"
    const invitation = await this.prisma.teamInvitation.findFirst({
      where: { token_hash: tokenHash, accepted_at: null },
    });

    if (!invitation) {
      throw new AppException('TOKEN_INVALID', 'Invitation token is invalid or has already been used');
    }

    if (invitation.expires_at < new Date()) {
      throw new AppException('TOKEN_EXPIRED', 'Invitation token has expired');
    }

    // Find the user whose email matches the invitation
    const user = await this.prisma.user.findFirst({
      where: { email: invitation.email, deleted_at: null },
      select: { id: true },
    });

    if (!user) {
      throw new AppException(
        'NOT_FOUND',
        'Please sign up first before accepting this invitation',
      );
    }

    // Guard against a race where the user became a member between lookup and write
    const existingMembership = await this.prisma.tenantMembership.findUnique({
      where: {
        tenant_id_user_id: { tenant_id: invitation.tenant_id, user_id: user.id },
      },
    });

    if (existingMembership) {
      throw new AppException('CONFLICT', 'User is already a member of this tenant');
    }

    // Cross-tenant write: create membership + mark invitation accepted atomically
    await this.prisma.$transaction(async (tx) => {
      await tx.tenantMembership.create({
        data: {
          tenant_id: invitation.tenant_id,
          user_id: user.id,
          role: invitation.role,
        },
      });
      await tx.teamInvitation.update({
        where: { id: invitation.id },
        data: { accepted_at: new Date() },
      });
    });

    return {
      accepted: true,
      tenant_id: invitation.tenant_id,
      role: invitation.role,
    };
  }

  async cancel(tenantId: string, invitationId: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const invitation = await tx.teamInvitation.findFirst({
        where: { id: invitationId, tenant_id: tenantId },
        select: { id: true },
      });

      if (!invitation) {
        throw new AppException('NOT_FOUND', 'Invitation not found');
      }

      await tx.teamInvitation.delete({ where: { id: invitationId } });
    });
  }
}
