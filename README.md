# OMS SaaS Ecommerce Platform

Multi-tenant SaaS ecommerce platform. This repo contains the monorepo for the API, admin dashboard, shared packages, and infrastructure as code.

See:
- `.claude/CLAUDE.md` — engineering standards (canonical)
- `plan/omssaasplan.md` — master architecture & product plan
- `docs/onboarding.md` — new-developer setup
- `docs/env.md` — environment variable registry

## Layout

```
apps/
  api/        NestJS modular monolith
  admin/      Next.js merchant dashboard
packages/
  config/     shared eslint/tsconfig/tailwind presets
  shared-types/  Zod schemas shared across apps
  sdk/        typed TS client for the API
infra/        (Phase 9) Terraform + Helm
```

## Quick start (local dev)

Prereqs: Node 20, pnpm 9, Docker.

```bash
# 1. install
pnpm install

# 2. boot Postgres + Redis + MinIO + MailHog
pnpm db:up

# 3. apply migrations
cp .env.example .env
pnpm db:generate
pnpm db:migrate

# 4. start everything
pnpm dev          # api on :4000, admin on :3000
```

- API docs: <http://localhost:4000/docs>
- MailHog (dev mailbox): <http://localhost:8025>
- MinIO console: <http://localhost:9001> (user `omsaas` / pw `omsaas_dev_secret`)

## Commands

| Command | Purpose |
|---------|---------|
| `pnpm dev` | Run API + admin in watch mode |
| `pnpm lint` | Lint everything |
| `pnpm typecheck` | TypeScript check |
| `pnpm test` | Unit tests across all packages |
| `pnpm --filter @omsaas/api test:integration` | Integration tests (Testcontainers Postgres) |
| `pnpm --filter @omsaas/admin test:e2e` | Playwright E2E (run API + admin first) |
| `pnpm db:reset` | Wipe local DB and restart services |
| `pnpm db:studio` | Prisma Studio |
| `pnpm format` | Prettier write |

## Phase 1 deliverables (in this commit)

- Monorepo (Turborepo + pnpm) ✓
- NestJS API with config, Prisma, tenancy, auth, users, tenants, stores ✓
- Prisma schema + initial migration with **Row-Level Security** ✓
- Argon2id passwords, JWT (RS256) access + rotating refresh tokens ✓
- Email verification, forgot/reset password (links via MailHog) ✓
- TOTP-based 2FA enrollment + verification ✓
- Cross-tenant isolation integration test (the most important test) ✓
- Auth E2E integration test ✓
- Next.js admin: login, signup, verify-email, forgot/reset, MFA setup, dashboard shell ✓
- GitHub Actions CI ✓

Subsequent phases (catalog, orders, payments, etc.) are detailed in `plan/omssaasplan.md`.
