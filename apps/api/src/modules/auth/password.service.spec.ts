import { PasswordService } from './password.service.js';

describe('PasswordService', () => {
  const svc = new PasswordService();

  it('hashes and verifies a password', async () => {
    const hash = await svc.hash('correct-horse-battery-staple');
    expect(hash).toMatch(/^\$argon2id\$/);
    await expect(svc.verify(hash, 'correct-horse-battery-staple')).resolves.toBe(true);
    await expect(svc.verify(hash, 'wrong-password')).resolves.toBe(false);
  });

  it('produces distinct hashes for the same plaintext (salt)', async () => {
    const a = await svc.hash('same-input');
    const b = await svc.hash('same-input');
    expect(a).not.toBe(b);
  });
});
