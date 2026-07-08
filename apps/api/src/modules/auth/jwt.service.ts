import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import {
  generateKeyPairSync,
  type KeyObject,
  createPrivateKey,
  createPublicKey,
  sign as nodeSign,
  verify as nodeVerify,
} from 'node:crypto';

import type { AppEnv } from '../../config/env.js';
import { AppException } from '../../common/app-exception.js';

export interface AccessTokenPayload {
  sub: string;          // user id
  tid: string | null;   // tenant id
  sid: string | null;   // store id
  roles: string[];
  iat: number;
  exp: number;
  iss: string;
  aud: string;
}

@Injectable()
export class JwtService {
  private readonly log = new Logger(JwtService.name);
  private readonly privateKey: KeyObject;
  private readonly publicKey: KeyObject;
  private readonly ttl: number;
  private readonly issuer: string;
  private readonly audience: string;

  constructor(config: ConfigService<AppEnv, true>) {
    const privPath = config.get('JWT_ACCESS_PRIVATE_KEY_PATH', { infer: true });
    const pubPath = config.get('JWT_ACCESS_PUBLIC_KEY_PATH', { infer: true });

    if (!existsSync(privPath) || !existsSync(pubPath)) {
      this.log.warn(`JWT keys not found at ${privPath} / ${pubPath} — generating ephemeral dev keys`);
      const kp = generateKeyPairSync('rsa', { modulusLength: 2048 });
      mkdirSync(dirname(privPath), { recursive: true });
      writeFileSync(privPath, kp.privateKey.export({ type: 'pkcs8', format: 'pem' }));
      writeFileSync(pubPath, kp.publicKey.export({ type: 'spki', format: 'pem' }));
    }

    this.privateKey = createPrivateKey(readFileSync(privPath));
    this.publicKey = createPublicKey(readFileSync(pubPath));
    this.ttl = config.get('JWT_ACCESS_TTL_SECONDS', { infer: true });
    this.issuer = config.get('JWT_ISSUER', { infer: true });
    this.audience = config.get('JWT_AUDIENCE', { infer: true });
  }

  signAccessToken(payload: Pick<AccessTokenPayload, 'sub' | 'tid' | 'sid' | 'roles'>): {
    token: string;
    expiresIn: number;
  } {
    const now = Math.floor(Date.now() / 1000);
    const full: AccessTokenPayload = {
      ...payload,
      iat: now,
      exp: now + this.ttl,
      iss: this.issuer,
      aud: this.audience,
    };
    const header = { alg: 'RS256', typ: 'JWT' };
    const headerB64 = base64url(JSON.stringify(header));
    const payloadB64 = base64url(JSON.stringify(full));
    const signingInput = `${headerB64}.${payloadB64}`;
    const signature = nodeSign('RSA-SHA256', Buffer.from(signingInput), this.privateKey);
    const token = `${signingInput}.${signature.toString('base64url')}`;
    return { token, expiresIn: this.ttl };
  }

  /**
   * Produces a short-lived (15-minute) impersonation JWT signed with the same
   * RS256 key pair.  The payload carries `impersonated: true` so audit trails
   * and log queries can identify impersonation sessions.
   */
  signImpersonationToken(
    payload: Pick<AccessTokenPayload, 'sub' | 'tid' | 'sid' | 'roles'>,
  ): { token: string; expiresAt: Date } {
    const IMPERSONATION_TTL_SEC = 15 * 60; // 15 minutes
    const now = Math.floor(Date.now() / 1000);
    const full = {
      ...payload,
      impersonated: true,
      iat: now,
      exp: now + IMPERSONATION_TTL_SEC,
      iss: this.issuer,
      aud: this.audience,
    };
    const header = { alg: 'RS256', typ: 'JWT' };
    const headerB64 = base64url(JSON.stringify(header));
    const payloadB64 = base64url(JSON.stringify(full));
    const signingInput = `${headerB64}.${payloadB64}`;
    const signature = nodeSign('RSA-SHA256', Buffer.from(signingInput), this.privateKey);
    const token = `${signingInput}.${signature.toString('base64url')}`;
    return { token, expiresAt: new Date((now + IMPERSONATION_TTL_SEC) * 1000) };
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    const parts = token.split('.');
    if (parts.length !== 3) throw new AppException('TOKEN_INVALID', 'Invalid JWT format');
    const [headerB64, payloadB64, signatureB64] = parts as [string, string, string];
    const signingInput = `${headerB64}.${payloadB64}`;
    const valid = nodeVerify(
      'RSA-SHA256',
      Buffer.from(signingInput),
      this.publicKey,
      Buffer.from(signatureB64, 'base64url'),
    );
    if (!valid) throw new AppException('TOKEN_INVALID', 'Invalid signature');

    let payload: AccessTokenPayload;
    try {
      payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as AccessTokenPayload;
    } catch {
      throw new AppException('TOKEN_INVALID', 'Invalid JWT payload');
    }
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp <= now) throw new AppException('TOKEN_EXPIRED', 'Access token expired');
    if (payload.iss !== this.issuer) throw new AppException('TOKEN_INVALID', 'Bad issuer');
    if (payload.aud !== this.audience) throw new AppException('TOKEN_INVALID', 'Bad audience');
    return payload;
  }
}

function base64url(input: string): string {
  return Buffer.from(input).toString('base64url');
}
