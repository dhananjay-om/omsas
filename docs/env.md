# Environment Variables

Every var the app reads, with defaults and notes. Mirror `.env.example`.

| Variable | Default | Notes |
|----------|---------|-------|
| `NODE_ENV` | `development` | `development`, `test`, `staging`, `production` |
| `API_PORT` | `4000` | NestJS port |
| `API_BASE_URL` | `http://localhost:4000` | API external URL (used in emails for now) |
| `ADMIN_PORT` | `3000` | Next.js port |
| `ADMIN_BASE_URL` | `http://localhost:3000` | Admin external URL — used in verification/reset email links and CORS |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:4000` | Browser-visible API URL |
| `DATABASE_URL` | — | Postgres connection string. Required. |
| `REDIS_URL` | `redis://localhost:6379` | Redis connection |
| `JWT_ACCESS_PRIVATE_KEY_PATH` | `./keys/jwt-access-private.pem` | RS256 private key. Auto-generated if missing in dev. |
| `JWT_ACCESS_PUBLIC_KEY_PATH` | `./keys/jwt-access-public.pem` | RS256 public key. |
| `JWT_ACCESS_TTL_SECONDS` | `900` | 15 min |
| `JWT_REFRESH_TTL_SECONDS` | `2592000` | 30 days |
| `JWT_ISSUER` | `omsaas` | JWT `iss` |
| `JWT_AUDIENCE` | `omsaas-api` | JWT `aud` |
| `SMTP_HOST` | `localhost` | MailHog in dev |
| `SMTP_PORT` | `1025` | MailHog |
| `SMTP_USER` / `SMTP_PASSWORD` | empty | Production only |
| `EMAIL_FROM` | `no-reply@omsaas.local` | Sender for transactional emails |
| `S3_ENDPOINT` | `http://localhost:9000` | MinIO in dev, AWS S3 in prod |
| `S3_REGION` | `us-east-1` | |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY` | dev defaults | Override in prod with IAM role / secret manager |
| `S3_BUCKET` | `omsaas-dev` | |
| `S3_FORCE_PATH_STYLE` | `true` | Required for MinIO; usually `false` for AWS |
| `GOOGLE_OAUTH_ENABLED` | `false` | TODO when client id available |
| `GOOGLE_OAUTH_CLIENT_ID` | empty | |
| `GOOGLE_OAUTH_CLIENT_SECRET` | empty | |
| `HCAPTCHA_ENABLED` | `false` | Enable in prod |
| `HCAPTCHA_SECRET` | empty | |
| `RATE_LIMIT_GLOBAL_PER_MIN` | `600` | Global throttle ceiling per IP |
| `LOG_LEVEL` | `info` | `debug` in dev, `info`+ in prod |

## Secrets policy

- Never commit `.env`. Only `.env.example` is tracked.
- In production, secrets live in AWS Secrets Manager (Phase 9 onward).
- Rotate JWT keys via expand → migrate → contract: roll public key into trust set, sign with new private key after grace window.
