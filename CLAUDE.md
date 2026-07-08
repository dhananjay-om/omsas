# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> Engineering standards, architecture principles, and AI coding rules are in `.claude/CLAUDE.md` (loaded automatically). This file covers the practical, implementation-specific details needed to work in the current codebase.

---

## Commands

### Development

```bash
pnpm install                          # install all workspace deps
pnpm db:up                            # start Postgres, Redis, MinIO, MailHog via Docker
pnpm db:migrate                       # apply Prisma migrations (runs against DATABASE_URL)
pnpm db:generate                      # regenerate Prisma client after schema changes
pnpm dev                              # API on :4000 + admin on :3000 (watch mode)
```

### Testing

```bash
pnpm test                             # unit tests across all packages (Jest)
pnpm --filter @omsaas/api test        # API unit tests only
pnpm --filter @omsaas/api test -- --testPathPattern=password.service   # single unit test file
pnpm --filter @omsaas/api test:integration                             # integration tests (requires Docker)
pnpm --filter @omsaas/api test:integration -- --testPathPattern=auth   # single integration test
pnpm --filter @omsaas/admin test:e2e  # Playwright E2E (requires API + admin running)
```

Integration tests spin up a real Postgres container via Testcontainers (`@testcontainers/postgresql`) and run `prisma migrate deploy` against it. Docker must be running.

Unit test files: `src/**/*.spec.ts` (Jest config: `apps/api/jest.config.cjs`)
Integration test files: `test/**/*.integration-spec.ts` (Jest config: `apps/api/jest.integration.config.cjs`)

### Quality

```bash
pnpm lint                             # ESLint across all packages (0 warnings allowed)
pnpm typecheck                        # tsc --noEmit across all packages
pnpm format                           # Prettier write
pnpm format:check                     # Prettier check (used in CI)
```

### Database

```bash
pnpm db:reset                         # wipe volumes + restart services (destructive)
pnpm db:studio                        # Prisma Studio UI
pnpm db:down                          # stop all Docker services
```

---

## Architecture

### Monorepo layout

Turborepo + pnpm workspaces. Build order is dependency-aware (`^build`).

| Package | Name | Role |
|---------|------|------|
| `apps/api` | `@omsaas/api` | NestJS modular monolith, port 4000 |
| `apps/admin` | `@omsaas/admin` | Next.js 14 merchant dashboard, port 3000 |
| `packages/shared-types` | `@omsaas/shared-types` | Zod schemas + TypeScript types shared across apps |
| `packages/sdk` | `@omsaas/sdk` | Typed fetch client (`OmsaasClient`) for the API |
| `packages/config` | `@omsaas/config` | Shared ESLint, tsconfig, Tailwind presets |

### API request lifecycle

Every HTTP request flows through these layers in order:

1. **`TenantResolverMiddleware`** — creates an `AsyncLocalStorage` (ALS) scope containing `{ tenantId: null, userId: null, storeId, isSuperAdmin: false, requestId }`. `storeId` is pulled from the `X-Store-Id` header if present.
2. **`JwtAuthGuard`** (global, applied to every route) — validates the Bearer JWT, then writes `tenantId` and `userId` into the ALS context via `TenantContext`. Routes decorated with `@Public()` skip validation.
3. **`TenantGuard`** (opt-in per controller) — asserts that `tenantId` is non-null. Use on any controller that requires an active tenant.
4. **`ValidationPipe`** (global) — class-validator with `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`.
5. **Controller → Service** — controllers are thin (routing + DTO binding only). All business logic lives in services.
6. **`PrismaService.withTenantContext(tenantId, fn)`** — wraps DB operations in a transaction that executes `SET LOCAL app.tenant_id = '...'`, activating PostgreSQL RLS policies. Pass `null` for super-admin to set `bypass_rls = 'on'` instead.
7. **`ResponseEnvelopeInterceptor`** (global) — wraps every successful response in `{ data, meta: { request_id, took_ms }, errors: null }`.
8. **`AppExceptionFilter`** (global) — converts `AppException` and NestJS `HttpException` to `{ data: null, errors: [{ code, message, field?, trace_id }] }`.

### TenantContext / ALS

`TenantContext` (`src/tenancy/tenant-context.ts`) is an `AsyncLocalStorage`-backed injectable. Inject it in services to read `ctx.requireTenant()` or `ctx.requireUser()` — these throw if the value is absent.

### Error handling

Throw `AppException` from any service for domain errors. The constructor takes a typed `AppErrorCode` (defined in `src/common/app-exception.ts`) which determines the HTTP status automatically — no need to pick status codes manually.

```ts
throw new AppException('NOT_FOUND', 'Product not found', { field: 'id' });
```

### Auth system

- **Passwords:** Argon2id via `PasswordService`.
- **JWT:** RS256 asymmetric keys. Key paths come from `JWT_ACCESS_PRIVATE_KEY_PATH` / `JWT_ACCESS_PUBLIC_KEY_PATH` env vars. Keys must be generated locally before first run (not included in repo).
- **Refresh tokens:** opaque, stored as a hash in `refresh_tokens` table with family-based rotation detection (token reuse invalidates the whole family).
- **MFA:** TOTP via `otplib`. Enrollment stores an encrypted secret in `mfa_secrets`.
- **Email flows:** verification + password reset tokens are single-use, hashed, and expiring.

### SDK

`OmsaasClient` (`packages/sdk/src/client.ts`) is the only way the admin app talks to the API. All API calls in `apps/admin` must go through this client — no raw `fetch`. The client reads `NEXT_PUBLIC_API_BASE_URL` via the admin's env config.

### Admin app

Next.js 14 App Router. Route groups:
- `(auth)` — login, signup, verify-email, forgot/reset password, MFA setup (public routes)
- `(dashboard)` — authenticated merchant pages

### Current phase (Phase 1)

Implemented modules: `auth`, `users`, `tenants`, `stores`. The Prisma schema covers: `tenants`, `users`, `tenant_memberships`, `stores`, `email_verification_tokens`, `password_reset_tokens`, `refresh_tokens`, `mfa_secrets`, `audit_logs`. RLS policies are applied in the first migration (`20260101000000_init`).

Catalog, orders, payments, and all subsequent domain modules are planned in `plan/omssaasplan.md`.

---

## Local service endpoints

| Service | URL | Credentials |
|---------|-----|-------------|
| API | `http://localhost:4000` | — |
| API docs (Swagger) | `http://localhost:4000/docs` | — |
| Admin | `http://localhost:3000` | — |
| MailHog | `http://localhost:8025` | — |
| MinIO console | `http://localhost:9001` | `omsaas` / `omsaas_dev_secret` |

---

## Environment

Copy `.env.example` to `.env`. All API env vars are Zod-validated at startup (`apps/api/src/config/env.ts`) — a missing required var will crash the process with a clear error. JWT RSA keys must be generated separately and their paths set in `JWT_ACCESS_PRIVATE_KEY_PATH` / `JWT_ACCESS_PUBLIC_KEY_PATH`.
