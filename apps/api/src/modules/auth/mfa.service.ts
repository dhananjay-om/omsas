import { Injectable } from '@nestjs/common';
import { authenticator } from 'otplib';
import { randomBytes } from 'node:crypto';
import { toDataURL } from 'qrcode';

@Injectable()
export class MfaService {
  generateSecret(): string {
    return authenticator.generateSecret();
  }

  buildOtpAuthUrl(email: string, secret: string): string {
    return authenticator.keyuri(email, 'OMS SaaS', secret);
  }

  async buildQrCode(otpAuthUrl: string): Promise<string> {
    return toDataURL(otpAuthUrl);
  }

  verify(secret: string, code: string): boolean {
    return authenticator.verify({ token: code, secret });
  }

  generateRecoveryCodes(count = 10): string[] {
    return Array.from({ length: count }, () =>
      randomBytes(5).toString('hex').match(/.{1,5}/g)!.join('-'),
    );
  }
}
