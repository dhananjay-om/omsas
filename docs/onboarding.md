# Developer Onboarding

Goal: a new engineer ships their first PR within their first 2 days.

## 1. Install prerequisites

- Node.js 20 LTS (`nvm install 20 && nvm use 20`)
- pnpm 9 (`npm i -g pnpm@9`)
- Docker Desktop or Docker Engine

## 2. Clone and install

```bash
git clone <repo>
cd OMSAS
pnpm install
cp .env.example .env
```

## 3. Boot dependencies

```bash
pnpm db:up           # Postgres, Redis, MinIO, MailHog
pnpm db:generate     # generate Prisma client
pnpm db:migrate      # apply initial migration with RLS
```

## 4. Start the apps

```bash
pnpm dev
```

- API: <http://localhost:4000>
- API docs: <http://localhost:4000/docs>
- Admin: <http://localhost:3000>
- MailHog inbox: <http://localhost:8025>
- MinIO console: <http://localhost:9001>

## 5. Verify your environment

1. Open <http://localhost:3000/signup>, create an account.
2. Check MailHog for the verification email; click the link.
3. Sign in.
4. Go to `/settings/mfa` and enroll 2FA with any authenticator app.
5. Sign out, sign back in with email + password + 6-digit code.

## 6. Read these next

- `.claude/CLAUDE.md` — coding standards, multi-tenant rules, security
- `plan/omssaasplan.md` — product & architecture
- `apps/api/src/modules/auth/auth.service.ts` — reference implementation

## 7. Run the tests

```bash
pnpm test                                          # unit
pnpm --filter @omsaas/api test:integration         # RLS + auth integration
pnpm --filter @omsaas/admin test:e2e               # Playwright (start servers first)
```

## 8. Pick your first task

- Read the open issues.
- Pair on a small PR with someone in your bounded context (catalog, orders, etc.).
- Conform to CLAUDE.md and use the agents in `.claude/agents/` (tenant-isolation-auditor, prisma-migration-writer, api-contract-writer, test-author).
