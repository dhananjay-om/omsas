import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';

/**
 * Proves that the RLS policies created in the initial migration prevent
 * cross-tenant reads. This is the most important test in the codebase.
 *
 * Requires Docker. Run via `pnpm --filter @omsaas/api test:integration`.
 */

jest.setTimeout(120_000);

describe('Tenant isolation (RLS)', () => {
  let pg: StartedPostgreSqlContainer;
  let prisma: PrismaClient;
  let tenantA: { id: string };
  let tenantB: { id: string };

  beforeAll(async () => {
    pg = await new PostgreSqlContainer('postgres:16-alpine').start();
    const url = pg.getConnectionUri();
    process.env.DATABASE_URL = url;

    execSync(`pnpm prisma migrate deploy`, {
      cwd: __dirname + '/..',
      env: { ...process.env, DATABASE_URL: url },
      stdio: 'inherit',
    });

    prisma = new PrismaClient({ datasources: { db: { url } } });

    tenantA = await prisma.tenant.create({ data: { name: 'Tenant A' } });
    tenantB = await prisma.tenant.create({ data: { name: 'Tenant B' } });

    await prisma.store.create({
      data: {
        tenant_id: tenantA.id,
        handle: 'tenant-a-store',
        name: 'A Store',
        currency: 'USD',
        timezone: 'UTC',
        status: 'active',
      },
    });
    await prisma.store.create({
      data: {
        tenant_id: tenantB.id,
        handle: 'tenant-b-store',
        name: 'B Store',
        currency: 'USD',
        timezone: 'UTC',
        status: 'active',
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await pg.stop();
  });

  it('SELECT in tenant A context returns only tenant A rows', async () => {
    const rows = await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`SET LOCAL app.tenant_id = '${tenantA.id}'`);
      return tx.store.findMany();
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.tenant_id).toBe(tenantA.id);
  });

  it('SELECT in tenant B context returns only tenant B rows', async () => {
    const rows = await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`SET LOCAL app.tenant_id = '${tenantB.id}'`);
      return tx.store.findMany();
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.tenant_id).toBe(tenantB.id);
  });

  it('SELECT with no tenant context returns no rows from RLS-protected tables', async () => {
    const rows = await prisma.$transaction(async (tx) => {
      // No SET LOCAL — app.tenant_id is empty → policy filters everything out
      return tx.store.findMany();
    });
    expect(rows).toHaveLength(0);
  });

  it('INSERT into wrong tenant_id is blocked by WITH CHECK policy', async () => {
    await expect(
      prisma.$transaction(async (tx) => {
        await tx.$executeRawUnsafe(`SET LOCAL app.tenant_id = '${tenantA.id}'`);
        await tx.store.create({
          data: {
            tenant_id: tenantB.id, // wrong tenant
            handle: 'sneaky',
            name: 'Sneaky',
            currency: 'USD',
            timezone: 'UTC',
            status: 'active',
          },
        });
      }),
    ).rejects.toThrow(/row-level security|new row violates/i);
  });

  it('bypass mode (super admin) can see all rows', async () => {
    const rows = await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`SET LOCAL app.bypass_rls = 'on'`);
      return tx.store.findMany();
    });
    expect(rows).toHaveLength(2);
  });
});
