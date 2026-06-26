# OMS SaaS Ecommerce Platform — Project Instructions (CLAUDE.md)

> This document is the **single source of truth** for AI assistants and engineers contributing to the OMS SaaS Ecommerce Platform. It defines the vision, technical standards, architectural rules, and operating model for the project. All AI-generated code, documentation, and design proposals **must** comply with this document.

---

## 1. Project Vision

**OMS SaaS Ecommerce Platform** is a fully multi-tenant, cloud-native, API-first SaaS commerce platform that empowers merchants to launch, operate, and scale online stores without managing infrastructure. It is conceived as a *next-generation alternative* to Shopify, BigCommerce, and CommerceTools — combining the merchant-friendliness of Shopify, the extensibility of CommerceTools, and the affordability of WooCommerce.

The platform enables:

- Unlimited stores under one merchant account.
- Per-tenant data isolation with strong security guarantees.
- A composable, headless commerce architecture that supports both turnkey storefronts and custom frontends.
- A scalable, plugin-friendly ecosystem of themes, apps, payment gateways, and shipping providers.
- A super-admin control plane for operating the SaaS at scale.

We are **not building a clone of Shopify**. We are building a platform that learns from Shopify's strengths, BigCommerce's API design, and CommerceTools' composability — while solving for emerging markets, modern AI-first commerce, and developer extensibility.

---

## 2. Goals

| # | Goal | Description |
|---|------|-------------|
| G1 | **Multi-tenant SaaS** | Single codebase, single deployment, isolated tenants. |
| G2 | **API-first** | Every UI surface is built on top of public APIs (REST + GraphQL). |
| G3 | **Headless-ready** | Storefronts decoupled from admin; supports custom frontends. |
| G4 | **Horizontally scalable** | Stateless services, queue-driven workers, sharded data layers. |
| G5 | **Plugin & app ecosystem** | Third-party developers can extend the platform via apps and webhooks. |
| G6 | **Compliance-grade security** | SOC2, GDPR, PCI-DSS readiness from day one. |
| G7 | **Observability-first** | Every service emits structured logs, metrics, and traces. |
| G8 | **Developer-friendly** | Strong typing, clear contracts, generated SDKs, great DX. |
| G9 | **AI-native** | First-class AI hooks for content, search, analytics, and support. |
| G10 | **Global** | i18n, multi-currency, multi-region from inception. |

---

## 3. Tech Stack

### Backend
- **Runtime:** Node.js 20 LTS
- **Language:** TypeScript 5.x (strict mode)
- **Framework:** NestJS 10.x (modular monolith → microservices on demand)
- **ORM:** Prisma 5.x
- **Database:** PostgreSQL 16 (primary), Redis 7 (cache, session, queues)
- **Queues:** BullMQ on Redis
- **Search:** OpenSearch 2.x
- **Object Storage:** S3-compatible (AWS S3, MinIO for dev)
- **Auth:** OAuth 2.1, JWT (short-lived) + Refresh Tokens (opaque, rotating)

### Frontend
- **Framework:** Next.js 14 (App Router, RSC)
- **UI Library:** React 18
- **Styling:** Tailwind CSS 3.x
- **Component Library:** Shadcn UI (Radix primitives)
- **State:** TanStack Query, Zustand for local UI state
- **Forms:** React Hook Form + Zod

### Infrastructure & DevOps
- **Containers:** Docker
- **Orchestration:** Kubernetes (EKS on AWS)
- **CI/CD:** GitHub Actions
- **IaC:** Terraform
- **Service Mesh:** Istio (post-Phase 9)
- **API Gateway:** Kong or AWS API Gateway
- **CDN:** CloudFront / Cloudflare
- **Monitoring:** Prometheus + Grafana
- **Logging:** ELK Stack (Elasticsearch + Logstash + Kibana)
- **Tracing:** OpenTelemetry → Tempo / Jaeger
- **Error Tracking:** Sentry
- **Secrets:** AWS Secrets Manager / HashiCorp Vault

### Testing
- **Unit:** Jest, Vitest
- **Integration:** Supertest, Testcontainers
- **E2E:** Playwright
- **Load:** k6
- **Contract:** Pact (for inter-service APIs)

---

## 4. Architecture Principles

1. **Modular Monolith First, Microservices When Needed.** Start with NestJS modules sharing a single deployable. Extract a module to its own service only when scale, team boundary, or independent deploy pressure demands it.
2. **Tenant-Awareness Is Mandatory.** Every query, every cache key, every event MUST carry a `tenant_id`. There are no exceptions.
3. **API-First.** No internal UI shortcut. The admin dashboard talks to the same APIs that third-party apps would use.
4. **Idempotency by Default.** All mutating endpoints accept an `Idempotency-Key` header.
5. **Event-Driven Backbone.** Domain events are emitted on every state change and consumed asynchronously by interested modules.
6. **Failure Is Normal.** Retries, circuit breakers, dead-letter queues, exponential backoff. Plan for failure.
7. **Composition Over Inheritance.** Especially in domain modeling.
8. **Zero Trust Between Services.** mTLS, signed JWTs, service identities.
9. **Statelessness.** Application servers hold no user-session state; everything is in Redis or the DB.
10. **Backward Compatibility.** Public APIs are versioned and additive. Breaking changes require a new major version and a deprecation timeline.

---

## 5. Coding Standards

### General
- TypeScript `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`.
- ESLint + Prettier are mandatory; pre-commit hooks enforce them.
- No `any`. Use `unknown` with type narrowing or generics.
- No `// @ts-ignore`. Use `// @ts-expect-error` with a comment explaining why.
- Prefer `const` over `let`. Never use `var`.
- Prefer immutable data structures.
- Functions should do one thing. Max ~50 LOC; refactor if longer.
- No magic numbers — extract to named constants.

### NestJS
- One module per bounded context (e.g., `CatalogModule`, `OrderModule`).
- Controllers are thin — only routing, validation, response shaping.
- Business logic lives in **services** or **use-case classes**.
- Repositories abstract Prisma access; no `prismaService.x.findMany` outside repositories.
- DTOs are validated with `class-validator` + `class-transformer`.

### Frontend (Next.js)
- Server Components by default; opt into Client Components only when needed.
- Co-locate components, styles, and tests.
- All API calls go through a generated TypeScript SDK — no raw `fetch` in components.
- Tailwind classes only; no inline styles, no CSS-in-JS.
- Accessibility (WCAG 2.1 AA) is non-negotiable.

### Git Commit Style
- **Conventional Commits**: `feat(scope): ...`, `fix(scope): ...`, `chore(scope): ...`.
- Imperative mood: "add", not "added".
- Reference issue IDs: `feat(catalog): add bulk import (#1234)`.

---

## 6. Folder Structure

See `plan/omssaasplan.md` Section 19 for the full layout. The high-level monorepo structure:

```
omsaas/
├── apps/
│   ├── api/                # NestJS backend (modular monolith)
│   ├── admin/              # Next.js merchant + super-admin dashboard
│   ├── storefront/         # Next.js customer-facing storefront template
│   └── worker/             # BullMQ workers
├── packages/
│   ├── shared-types/       # Cross-app TypeScript types (Zod schemas, DTOs)
│   ├── sdk/                # Auto-generated client SDK
│   ├── ui/                 # Shared React components
│   ├── config/             # ESLint, tsconfig, tailwind presets
│   └── utils/              # Shared utilities
├── infra/
│   ├── terraform/
│   ├── helm/
│   └── docker/
├── scripts/
├── docs/
└── .github/workflows/
```

---

## 7. Naming Conventions

| Asset | Convention | Example |
|-------|------------|---------|
| Files (TS) | `kebab-case` | `order-service.ts` |
| React components | `PascalCase` | `OrderTable.tsx` |
| Variables / functions | `camelCase` | `getOrderById` |
| Types / Interfaces / Classes | `PascalCase` | `OrderRepository` |
| Enums | `PascalCase`, members `SCREAMING_SNAKE_CASE` | `OrderStatus.PENDING_PAYMENT` |
| DB tables | `snake_case`, plural | `order_line_items` |
| DB columns | `snake_case` | `created_at` |
| REST URLs | `kebab-case`, plural resources | `/api/v1/draft-orders` |
| Env vars | `SCREAMING_SNAKE_CASE` | `DATABASE_URL` |
| Branches | `<type>/<scope>-<short-description>` | `feat/catalog-bulk-import` |
| Feature flags | `kebab-case` | `ai-product-description` |

---

## 8. API Standards

- **Base path:** `/api/v{major}/...` (e.g., `/api/v1/products`).
- **GraphQL endpoint:** `/graphql` for advanced clients.
- **Auth:** `Authorization: Bearer <jwt>` for users, `X-Api-Key: ...` for app integrations.
- **Tenant scoping:** every request must resolve a tenant via JWT claim or `X-Store-Id` header; missing tenant context = `400`.
- **Idempotency:** `Idempotency-Key: <uuid>` accepted on all POST/PUT/PATCH mutations.
- **Pagination:** cursor-based, `?limit=50&cursor=...`. Page-based available for admin listings.
- **Filtering:** `?filter[status]=active&filter[price][gte]=100`.
- **Sorting:** `?sort=-created_at,name`.
- **Sparse fieldsets:** `?fields=id,name,price`.
- **Standard response envelope:**

```json
{
  "data": { ... },
  "meta": { "request_id": "...", "page": { ... } },
  "errors": null
}
```

- **Standard error envelope:**

```json
{
  "data": null,
  "errors": [
    {
      "code": "VALIDATION_ERROR",
      "message": "Email is required",
      "field": "email",
      "trace_id": "..."
    }
  ]
}
```

- **HTTP status codes:** `200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`, `503`. No custom codes.
- **Rate limiting:** every endpoint behind a token bucket; limits per plan tier.
- **Webhooks:** signed with HMAC-SHA256 using a per-tenant secret. Retried with exponential backoff up to 24 hours.

---

## 9. Security Standards

- **Authentication:** Argon2id password hashing, mandatory TOTP-based 2FA for admin/staff, optional WebAuthn.
- **Authorization:** RBAC + ABAC hybrid. Roles: `super_admin`, `merchant_owner`, `merchant_staff`, `customer`, `app`.
- **Tenant Isolation:** enforced at three layers — Prisma middleware, PostgreSQL RLS policies, and application-layer guards.
- **Transport:** TLS 1.3 only.
- **At-rest:** AES-256 encryption for sensitive fields (PII, payment metadata).
- **PCI-DSS:** never store raw card data. Use payment gateway tokens.
- **OWASP Top 10:** mitigations baked in — input validation, parameterized queries (Prisma), CSP headers, CSRF tokens for cookie-auth flows, output escaping.
- **Rate Limiting:** per-IP, per-user, per-tenant, per-API-key tiers.
- **Audit Logs:** every admin action and sensitive customer action is logged with actor, target, timestamp, IP, user agent.
- **Secrets:** never in code, never in env files committed to git. AWS Secrets Manager + sealed-secrets in Kubernetes.
- **Dependency Scanning:** Dependabot + Snyk on every PR.
- **SAST/DAST:** SonarQube + OWASP ZAP nightly.

---

## 10. Multi-Tenant Rules

1. Every tenant is identified by an immutable UUID `tenant_id`.
2. Every business table includes a `tenant_id` column (NOT NULL, indexed).
3. PostgreSQL **Row-Level Security** policies enforce `tenant_id = current_setting('app.tenant_id')`.
4. Application sets `app.tenant_id` via `SET LOCAL` at the start of each transaction.
5. Prisma middleware injects `tenant_id` into every query and verifies it on read.
6. Redis keys are namespaced: `tenant:<tenant_id>:resource:<resource_id>`.
7. S3 paths are tenant-prefixed: `tenants/<tenant_id>/...`.
8. OpenSearch indices are per-tenant or use a tenant filter (depending on scale tier).
9. Background jobs carry `tenant_id` in their payload and re-establish tenant context on execution.
10. Cross-tenant data access is **explicitly forbidden** outside of super-admin operations, which are logged and require elevated permissions.

---

## 11. Database Standards

- **Engine:** PostgreSQL 16.
- **Schema migrations:** Prisma Migrate, forward-only. Down migrations are not used in production.
- **Naming:** `snake_case`, plural tables. Primary keys are `id UUID DEFAULT gen_random_uuid()`.
- **Timestamps:** every table has `created_at TIMESTAMPTZ` and `updated_at TIMESTAMPTZ`.
- **Soft delete:** `deleted_at TIMESTAMPTZ NULL` where applicable; queries filter by default.
- **Foreign keys:** always declared. `ON DELETE` behavior explicitly chosen.
- **Indexes:** every FK is indexed. Composite indexes for hot query paths. Use `EXPLAIN ANALYZE` before merging.
- **Partitioning:** large tables (`orders`, `order_events`, `audit_logs`) partitioned by `tenant_id` hash + `created_at` range as scale demands.
- **JSONB:** allowed for flexible attributes (e.g., product attributes, theme settings), but indexed via GIN.
- **No raw SQL** outside repositories. Audit trail required if exceptions are made.

---

## 12. Git Workflow

- **Trunk-based** with short-lived feature branches (max 3 days).
- `main` is always deployable. Protected: PR required, 2 reviewers, all checks green.
- `develop` (optional) for integration. Default model is direct-to-main with feature flags.
- **Tags:** semver — `v1.4.0`. Release branches `release/v1.4.x` for hotfixes.
- **Pull Requests:**
  - Must reference an issue.
  - Must include a description, screenshots/loom for UI changes, test plan.
  - Must update relevant docs in `/docs`.
  - CI must pass: lint, type-check, unit, integration, security scan.

### Branch Naming

```
<type>/<scope>-<short-description>

Types: feat | fix | chore | refactor | docs | test | perf | hotfix
Scope: catalog | order | auth | infra | admin | storefront | ...

Examples:
  feat/catalog-bulk-import
  fix/order-checkout-tax-calc
  hotfix/auth-jwt-expiry
```

---

## 13. Documentation Rules

- Every public API endpoint has OpenAPI spec generated from NestJS decorators.
- Every module has a `README.md` at its root explaining responsibility, exposed services, events emitted.
- ADRs (Architecture Decision Records) live in `/docs/adr/NNNN-title.md`. One per non-trivial decision.
- All env vars are documented in `/docs/env.md` with type, default, and example.
- The `/docs/runbooks/` folder contains operational runbooks (incidents, rollbacks, on-call).
- Do not let docs drift — a PR is incomplete if it changes behavior without updating docs.

---

## 14. AI Coding Rules

These rules govern AI assistants (including Claude) when contributing code to this repo.

1. **Always read this file first.** Before generating any code, ingest `.claude/CLAUDE.md` and the relevant module `README.md`.
2. **Never bypass tenant isolation.** Generated queries MUST include `tenant_id` scoping.
3. **Never write `any`.** Use proper types or generics.
4. **Never invent secrets, URLs, or third-party endpoints.** Ask for them or load from env.
5. **Never disable lint, type-check, or test rules** to make code "work".
6. **Always write tests for new logic.** Unit tests for services, integration tests for repositories, E2E for user-facing flows.
7. **Never commit `.env` files or secrets.**
8. **Prefer extending existing modules** over creating new ones.
9. **Stay within the architecture.** Do not add new frameworks, new languages, or new databases without an ADR.
10. **Explain trade-offs.** When proposing significant changes, surface alternatives considered.

---

## 15. Performance Rules

- **API p95 latency targets:** read endpoints < 200ms, write endpoints < 500ms.
- **TTFB (storefront):** < 200ms via CDN cache + SSR.
- **Database queries:** no N+1. Use Prisma `include` / batched loaders. Reviewed via slow query log.
- **Caching:** read-through cache for hot reads (product, store config). Cache invalidation on write events.
- **Pagination:** every list endpoint paginated. Default limit 25, max 100.
- **Image delivery:** via CDN with on-the-fly resize, WebP/AVIF, lazy loading.
- **Bundle size (admin):** target < 250KB JS gzipped per route.
- **Cold-start:** workers warm within 5s of deployment.
- **DB connection pooling:** PgBouncer in front of Postgres.

---

## 16. Testing Strategy

| Layer | Tool | Required Coverage |
|-------|------|-------------------|
| Unit | Jest / Vitest | ≥ 80% statements on business logic |
| Integration | Jest + Testcontainers (Postgres, Redis) | All repositories, all event handlers |
| Contract | Pact | All inter-service / public APIs |
| E2E | Playwright | All critical user journeys (checkout, signup, store creation) |
| Performance | k6 | Load test on every release candidate |
| Security | OWASP ZAP, Snyk | Nightly + pre-release |
| Accessibility | axe-core | All admin pages |

- **No flaky tests.** A test that fails intermittently is treated as a bug.
- **Test data builders** (factory pattern) — no inline fixtures.
- **Tenant isolation tested explicitly** — every repository must have a test that verifies it cannot read another tenant's data.

---

## 17. Deployment Strategy

- **Environments:** `local` → `dev` → `staging` → `production`.
- **Strategy:** GitOps via ArgoCD; commits to `main` produce a release candidate; staging auto-deploys; production gated on manual approval + smoke tests.
- **Release pattern:** Blue/Green for the API, rolling for workers, canary (5% → 25% → 100%) for storefront.
- **Rollback:** one-click rollback via ArgoCD; DB migrations are forward-only and additive (expand → migrate → contract pattern).
- **Feature flags:** all risky features behind LaunchDarkly / Unleash flags.
- **Observability gates:** post-deploy, the pipeline watches error rates, latency, saturation for 15 minutes; auto-rollback if SLOs breached.
- **Database migrations:** run in a separate pipeline step; long-running migrations execute as background jobs with status tracking.

---

## 18. Operating Principles for AI Assistants

When AI (including Claude Code) is asked to make changes:

1. **Plan before coding.** Output a brief plan before writing files.
2. **Touch the minimum necessary surface.** Don't refactor unrelated code.
3. **Match existing style.** Mirror neighboring code, not generic templates.
4. **Update tests and docs in the same PR.** Never leave docs to a follow-up.
5. **Surface assumptions.** State them explicitly so they can be challenged.
6. **Run the full test suite mentally before claiming completion.** Identify what could break.
7. **If unsure, ask.** Don't fabricate.

---

*End of CLAUDE.md. This file is canonical. Updates require an ADR and approval from the architecture council.*
