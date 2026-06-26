import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';

import type { AppEnv } from '../../config/env.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

@Injectable()
export class TokenService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<AppEnv, true>,
  ) {}

  /** Generate a random token. Returns the plaintext (return to user once)
   *  and the SHA-256 hash (store in DB). */
  generate(): { token: string; hash: string } {
    const token = randomBytes(32).toString('base64url');
    return { token, hash: this.hash(token) };
  }

  hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async createEmailVerificationToken(userId: string): Promise<string> {
    const { token, hash } = this.generate();
    await this.prisma.emailVerificationToken.create({
      data: {
        user_id: userId,
        token_hash: hash,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    return token;
  }

  async consumeEmailVerificationToken(token: string): Promise<string | null> {
    const hash = this.hash(token);
    const row = await this.prisma.emailVerificationToken.findFirst({
      where: { token_hash: hash, used_at: null, expires_at: { gt: new Date() } },
    });
    if (!row) return null;
    await this.prisma.emailVerificationToken.update({
      where: { id: row.id },
      data: { used_at: new Date() },
    });
    return row.user_id;
  }

  async createPasswordResetToken(userId: string): Promise<string> {
    const { token, hash } = this.generate();
    await this.prisma.passwordResetToken.create({
      data: {
        user_id: userId,
        token_hash: hash,
        expires_at: new Date(Date.now() + 30 * 60 * 1000),
      },
    });
    return token;
  }

  async consumePasswordResetToken(token: string): Promise<string | null> {
    const hash = this.hash(token);
    const row = await this.prisma.passwordResetToken.findFirst({
      where: { token_hash: hash, used_at: null, expires_at: { gt: new Date() } },
    });
    if (!row) return null;
    await this.prisma.passwordResetToken.update({
      where: { id: row.id },
      data: { used_at: new Date() },
    });
    return row.user_id;
  }
}
