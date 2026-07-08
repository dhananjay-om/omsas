import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes, randomUUID } from 'node:crypto';

import { AppException } from '../../common/app-exception.js';
import type { AppEnv } from '../../config/env.js';
import { EmailService } from '../../infrastructure/email.service.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';
import { TenantContext } from '../../tenancy/tenant-context.js';

import { JwtService } from './jwt.service.js';
import { MfaService } from './mfa.service.js';
import { PasswordService } from './password.service.js';
import { TokenService } from './token.service.js';

interface IssueTokensInput {
  userId: string;
  tenantId: string | null;
  storeId?: string | null;
  roles: string[];
  userAgent?: string | undefined;
  ip?: string | undefined;
}

@Injectable()
export class AuthService {
  private readonly log = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly password: PasswordService,
    private readonly tokens: TokenService,
    private readonly jwt: JwtService,
    private readonly mfa: MfaService,
    private readonly emails: EmailService,
    private readonly config: ConfigService<AppEnv, true>,
    private readonly tenantContext: TenantContext,
  ) {}

  async signup(input: {
    email: string;
    password: string;
    full_name: string;
    organization_name: string;
  }) {
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw new AppException('EMAIL_ALREADY_REGISTERED', 'Email already registered', { field: 'email' });

    const passwordHash = await this.password.hash(input.password);

    const { user, tenant } = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email: input.email, full_name: input.full_name, password_hash: passwordHash },
      });
      const tenant = await tx.tenant.create({
        data: { name: input.organization_name, billing_email: input.email },
      });
      await tx.tenantMembership.create({
        data: { tenant_id: tenant.id, user_id: user.id, role: 'merchant_owner' },
      });
      return { user, tenant };
    });

    const verificationToken = await this.tokens.createEmailVerificationToken(user.id);
    await this.sendVerificationEmail(user.email, verificationToken);

    // Auto-create a trialing subscription on the Starter plan
    try {
      const starterPlan = await this.prisma.withTenantContext(null, async (tx) => {
        return tx.subscriptionPlan.findUnique({ where: { handle: 'starter' } });
      });
      if (starterPlan) {
        const now = new Date();
        const trialEnd = new Date(now);
        trialEnd.setDate(trialEnd.getDate() + starterPlan.trial_days);
        await this.prisma.withTenantContext(tenant.id, async (tx) => {
          await tx.subscription.create({
            data: {
              tenant_id: tenant.id,
              plan_id: starterPlan.id,
              status: 'trialing',
              billing_interval: 'monthly',
              current_period_start: now,
              current_period_end: trialEnd,
              trial_ends_at: trialEnd,
            },
          });
        });
      }
    } catch (err) {
      // Non-fatal: subscription will be created on first billing page visit
      this.log.warn({ error: err }, 'Failed to create trial subscription');
    }

    const tokens = await this.issueTokens({
      userId: user.id,
      tenantId: tenant.id,
      roles: ['merchant_owner'],
    });

    return {
      user: this.toSessionUser(user),
      tokens,
    };
  }

  async login(input: { email: string; password: string; mfa_code?: string | undefined; userAgent?: string; ip?: string }) {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (!user) throw new AppException('INVALID_CREDENTIALS', 'Invalid email or password');
    if (user.locked_until && user.locked_until > new Date()) {
      throw new AppException('FORBIDDEN', 'Account locked. Try again later.');
    }

    const ok = await this.password.verify(user.password_hash, input.password);
    if (!ok) {
      await this.bumpFailedLogin(user.id, user.failed_login_count + 1);
      throw new AppException('INVALID_CREDENTIALS', 'Invalid email or password');
    }
    await this.prisma.user.update({
      where: { id: user.id },
      data: { failed_login_count: 0, locked_until: null },
    });

    if (user.mfa_enabled) {
      if (!input.mfa_code) {
        throw new AppException('MFA_REQUIRED', 'MFA code required');
      }
      const secret = await this.prisma.mfaSecret.findUnique({ where: { user_id: user.id } });
      if (!secret || !this.mfa.verify(secret.secret, input.mfa_code)) {
        throw new AppException('MFA_INVALID', 'Invalid MFA code');
      }
    }

    const membership = await this.prisma.tenantMembership.findFirst({
      where: { user_id: user.id },
      orderBy: { created_at: 'asc' },
    });

    const tokens = await this.issueTokens({
      userId: user.id,
      tenantId: membership?.tenant_id ?? null,
      roles: membership ? [membership.role] : [],
      userAgent: input.userAgent,
      ip: input.ip,
    });

    return { user: this.toSessionUser(user), tokens };
  }

  async verifyEmail(token: string) {
    const userId = await this.tokens.consumeEmailVerificationToken(token);
    if (!userId) throw new AppException('TOKEN_INVALID', 'Invalid or expired token');
    await this.prisma.user.update({
      where: { id: userId },
      data: { email_verified_at: new Date() },
    });
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    // Don't leak existence
    if (!user) return;
    const token = await this.tokens.createPasswordResetToken(user.id);
    const link = `${this.config.get('ADMIN_BASE_URL', { infer: true })}/reset-password?token=${encodeURIComponent(token)}`;
    await this.emails.send({
      to: user.email,
      subject: 'Reset your OMS SaaS password',
      text: `Reset your password: ${link}\n\nThis link expires in 30 minutes.`,
    });
  }

  async resetPassword(token: string, newPassword: string) {
    const userId = await this.tokens.consumePasswordResetToken(token);
    if (!userId) throw new AppException('TOKEN_INVALID', 'Invalid or expired token');
    const hash = await this.password.hash(newPassword);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { password_hash: hash } });
      // Invalidate every refresh token on password change.
      await tx.refreshToken.updateMany({
        where: { user_id: userId, revoked_at: null },
        data: { revoked_at: new Date() },
      });
    });
  }

  async refresh(refreshToken: string, meta: { userAgent?: string; ip?: string }) {
    const hash = this.tokens.hash(refreshToken);
    const existing = await this.prisma.refreshToken.findUnique({ where: { token_hash: hash } });
    if (!existing || existing.revoked_at || existing.expires_at < new Date()) {
      // Reuse detected — revoke the whole family
      if (existing) {
        await this.prisma.refreshToken.updateMany({
          where: { family: existing.family, revoked_at: null },
          data: { revoked_at: new Date() },
        });
      }
      throw new AppException('TOKEN_INVALID', 'Refresh token invalid');
    }

    const membership = await this.prisma.tenantMembership.findFirst({
      where: { user_id: existing.user_id },
      orderBy: { created_at: 'asc' },
    });

    return this.prisma.$transaction(async (tx) => {
      await tx.refreshToken.update({
        where: { id: existing.id },
        data: { revoked_at: new Date() },
      });
      const newRefresh = randomBytes(48).toString('base64url');
      const newHash = this.tokens.hash(newRefresh);
      const ttl = this.config.get('JWT_REFRESH_TTL_SECONDS', { infer: true });
      await tx.refreshToken.create({
        data: {
          user_id: existing.user_id,
          token_hash: newHash,
          family: existing.family,
          expires_at: new Date(Date.now() + ttl * 1000),
          user_agent: meta.userAgent ?? null,
          ip: meta.ip ?? null,
        },
      });
      const access = this.jwt.signAccessToken({
        sub: existing.user_id,
        tid: membership?.tenant_id ?? null,
        sid: null,
        roles: membership ? [membership.role] : [],
      });
      return {
        access_token: access.token,
        refresh_token: newRefresh,
        token_type: 'Bearer' as const,
        expires_in: access.expiresIn,
      };
    });
  }

  async mfaEnroll(userId: string, userEmail: string) {
    const secret = this.mfa.generateSecret();
    const recovery = this.mfa.generateRecoveryCodes();
    await this.prisma.mfaSecret.upsert({
      where: { user_id: userId },
      create: { user_id: userId, secret, recovery_codes: recovery, enabled_at: null },
      update: { secret, recovery_codes: recovery, enabled_at: null },
    });
    return {
      secret,
      otpauth_url: this.mfa.buildOtpAuthUrl(userEmail, secret),
      recovery_codes: recovery,
    };
  }

  async mfaVerify(userId: string, code: string) {
    const row = await this.prisma.mfaSecret.findUnique({ where: { user_id: userId } });
    if (!row) throw new AppException('NOT_FOUND', 'MFA not initialized');
    if (!this.mfa.verify(row.secret, code)) throw new AppException('MFA_INVALID', 'Invalid code');
    await this.prisma.$transaction(async (tx) => {
      await tx.mfaSecret.update({
        where: { user_id: userId },
        data: { enabled_at: new Date() },
      });
      await tx.user.update({ where: { id: userId }, data: { mfa_enabled: true } });
    });
  }

  // ---- helpers ----

  private async issueTokens(input: IssueTokensInput) {
    const access = this.jwt.signAccessToken({
      sub: input.userId,
      tid: input.tenantId,
      sid: input.storeId ?? null,
      roles: input.roles,
    });
    const refresh = randomBytes(48).toString('base64url');
    const family = randomUUID();
    const ttl = this.config.get('JWT_REFRESH_TTL_SECONDS', { infer: true });
    await this.prisma.refreshToken.create({
      data: {
        user_id: input.userId,
        token_hash: this.tokens.hash(refresh),
        family,
        expires_at: new Date(Date.now() + ttl * 1000),
        user_agent: input.userAgent ?? null,
        ip: input.ip ?? null,
      },
    });
    return {
      access_token: access.token,
      refresh_token: refresh,
      token_type: 'Bearer' as const,
      expires_in: access.expiresIn,
    };
  }

  private async bumpFailedLogin(userId: string, count: number) {
    const lockedUntil = count >= 10 ? new Date(Date.now() + 15 * 60 * 1000) : null;
    await this.prisma.user.update({
      where: { id: userId },
      data: { failed_login_count: count, locked_until: lockedUntil },
    });
  }

  private async sendVerificationEmail(email: string, token: string) {
    const link = `${this.config.get('ADMIN_BASE_URL', { infer: true })}/verify-email?token=${encodeURIComponent(token)}`;
    await this.emails.send({
      to: email,
      subject: 'Verify your OMS SaaS email',
      text: `Welcome! Verify your email: ${link}\n\nThis link expires in 24 hours.`,
    });
  }

  private toSessionUser(user: { id: string; email: string; full_name: string; email_verified_at: Date | null; mfa_enabled: boolean }) {
    return {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      email_verified_at: user.email_verified_at ? user.email_verified_at.toISOString() : null,
      mfa_enabled: user.mfa_enabled,
    };
  }
}
