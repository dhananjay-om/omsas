import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  API_PORT: z.coerce.number().default(4000),
  ADMIN_BASE_URL: z.string().url().default('http://localhost:3000'),
  STOREFRONT_BASE_URL: z.string().url().default('http://localhost:3001'),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url().default('redis://localhost:6379'),

  JWT_ACCESS_PRIVATE_KEY_PATH: z.string().default('./keys/jwt-access-private.pem'),
  JWT_ACCESS_PUBLIC_KEY_PATH: z.string().default('./keys/jwt-access-public.pem'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().default(900),
  JWT_REFRESH_TTL_SECONDS: z.coerce.number().default(60 * 60 * 24 * 30),
  JWT_ISSUER: z.string().default('omsaas'),
  JWT_AUDIENCE: z.string().default('omsaas-api'),

  SMTP_HOST: z.string().default('localhost'),
  SMTP_PORT: z.coerce.number().default(1025),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  EMAIL_FROM: z.string().email().default('no-reply@omsaas.local'),

  S3_ENDPOINT: z.string().url().default('http://localhost:9000'),
  S3_REGION: z.string().default('us-east-1'),
  S3_ACCESS_KEY: z.string().default('omsaas'),
  S3_SECRET_KEY: z.string().default('omsaas_dev_secret'),
  S3_BUCKET: z.string().default('omsaas-dev'),
  S3_FORCE_PATH_STYLE: z.coerce.boolean().default(true),

  GOOGLE_OAUTH_ENABLED: z.coerce.boolean().default(false),
  GOOGLE_OAUTH_CLIENT_ID: z.string().optional(),
  GOOGLE_OAUTH_CLIENT_SECRET: z.string().optional(),

  HCAPTCHA_ENABLED: z.coerce.boolean().default(false),
  HCAPTCHA_SECRET: z.string().optional(),

  RATE_LIMIT_GLOBAL_PER_MIN: z.coerce.number().default(600),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

  ADMIN_BASE_URL_FOR_LINKS: z.string().url().optional(),

  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv() {
  return envSchema.parse(process.env);
}
