import { execSync } from 'node:child_process';
import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import * as request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { AppExceptionFilter } from '../src/common/filters/app-exception.filter.js';
import { ResponseEnvelopeInterceptor } from '../src/common/interceptors/response-envelope.interceptor.js';

jest.setTimeout(180_000);

describe('Auth flows (E2E)', () => {
  let pg: StartedPostgreSqlContainer;
  let app: INestApplication;
  let server: import('http').Server;

  beforeAll(async () => {
    pg = await new PostgreSqlContainer('postgres:16-alpine').start();
    process.env.DATABASE_URL = pg.getConnectionUri();
    process.env.SMTP_HOST = 'localhost';
    process.env.SMTP_PORT = '1025';

    execSync('pnpm prisma migrate deploy', {
      cwd: __dirname + '/..',
      env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL },
      stdio: 'inherit',
    });

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api', { exclude: ['health'] });
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    app.useGlobalInterceptors(new ResponseEnvelopeInterceptor());
    app.useGlobalFilters(new AppExceptionFilter());
    await app.init();
    server = app.getHttpServer() as import('http').Server;
  });

  afterAll(async () => {
    await app?.close();
    await pg?.stop();
  });

  it('signup → login → /me returns the user', async () => {
    const email = `user_${Date.now()}@example.com`;
    const password = 'correct-horse-battery';

    const signup = await request(server).post('/api/v1/auth/signup').send({
      email,
      password,
      full_name: 'Test User',
      organization_name: 'Test Org',
    });
    expect(signup.status).toBe(201);
    expect(signup.body.data.user.email).toBe(email);
    expect(signup.body.data.tokens.access_token).toBeDefined();

    const login = await request(server).post('/api/v1/auth/login').send({ email, password });
    expect(login.status).toBe(201);
    expect(login.body.data.tokens.access_token).toBeDefined();

    const me = await request(server)
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${login.body.data.tokens.access_token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(email);
  });

  it('login with wrong password returns 401 INVALID_CREDENTIALS', async () => {
    const email = `bad_${Date.now()}@example.com`;
    await request(server).post('/api/v1/auth/signup').send({
      email,
      password: 'real-password-1234',
      full_name: 'Bad Login',
      organization_name: 'Bad Org',
    });

    const res = await request(server).post('/api/v1/auth/login').send({ email, password: 'wrong' });
    expect(res.status).toBe(401);
    expect(res.body.errors[0].code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects unknown bearer token with TOKEN_INVALID', async () => {
    const res = await request(server).get('/api/v1/me').set('Authorization', 'Bearer not-a-jwt');
    expect(res.status).toBe(401);
    expect(res.body.errors[0].code).toBe('TOKEN_INVALID');
  });
});
