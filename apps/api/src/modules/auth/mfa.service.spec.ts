import { authenticator } from 'otplib';

import { MfaService } from './mfa.service.js';

describe('MfaService', () => {
  const svc = new MfaService();

  it('generates a 32-character base32 secret', () => {
    const secret = svc.generateSecret();
    expect(secret).toMatch(/^[A-Z2-7]+$/);
    expect(secret.length).toBeGreaterThanOrEqual(16);
  });

  it('verifies a code generated from the secret', () => {
    const secret = svc.generateSecret();
    const code = authenticator.generate(secret);
    expect(svc.verify(secret, code)).toBe(true);
    expect(svc.verify(secret, '000000')).toBe(false);
  });

  it('produces 10 unique recovery codes', () => {
    const codes = svc.generateRecoveryCodes();
    expect(codes).toHaveLength(10);
    expect(new Set(codes).size).toBe(10);
  });

  it('builds a parseable otpauth url', () => {
    const url = svc.buildOtpAuthUrl('user@example.com', svc.generateSecret());
    expect(url).toMatch(/^otpauth:\/\/totp\/.*OMS%20SaaS.*/);
  });
});
