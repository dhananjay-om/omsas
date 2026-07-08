-- ============================================================================
-- OMS SaaS — Initial migration
-- Creates identity, tenancy, auth artifacts, audit log + multi-tenant RLS.
-- All forward-only. RLS is enforced via app.tenant_id session GUC.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- --------- Enums ----------
CREATE TYPE tenant_status AS ENUM ('active', 'suspended', 'archived');
CREATE TYPE store_status AS ENUM ('draft', 'active', 'suspended', 'archived', 'deleted');
CREATE TYPE tenant_membership_role AS ENUM (
  'merchant_owner', 'merchant_admin', 'store_manager', 'store_staff'
);

-- --------- Tables ----------
CREATE TABLE tenants (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(160) NOT NULL,
  status        tenant_status NOT NULL DEFAULT 'active',
  billing_email VARCHAR(254),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at    TIMESTAMPTZ
);

CREATE TABLE users (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email              VARCHAR(254) NOT NULL UNIQUE,
  password_hash      TEXT NOT NULL,
  full_name          VARCHAR(160) NOT NULL,
  email_verified_at  TIMESTAMPTZ,
  mfa_enabled        BOOLEAN NOT NULL DEFAULT FALSE,
  failed_login_count INTEGER NOT NULL DEFAULT 0,
  locked_until       TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at         TIMESTAMPTZ
);

CREATE TABLE tenant_memberships (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
  role        tenant_membership_role NOT NULL,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, user_id)
);
CREATE INDEX idx_tenant_memberships_tenant ON tenant_memberships(tenant_id);
CREATE INDEX idx_tenant_memberships_user   ON tenant_memberships(user_id);

CREATE TABLE stores (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  handle     VARCHAR(80) NOT NULL UNIQUE,
  name       VARCHAR(160) NOT NULL,
  currency   CHAR(3) NOT NULL,
  timezone   VARCHAR(60) NOT NULL,
  status     store_status NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_stores_tenant ON stores(tenant_id);

CREATE TABLE email_verification_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_evt_user  ON email_verification_tokens(user_id);
CREATE INDEX idx_evt_token ON email_verification_tokens(token_hash);

CREATE TABLE password_reset_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_prt_user  ON password_reset_tokens(user_id);
CREATE INDEX idx_prt_token ON password_reset_tokens(token_hash);

CREATE TABLE refresh_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  family     UUID NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  user_agent VARCHAR(512),
  ip         VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_rt_user   ON refresh_tokens(user_id);
CREATE INDEX idx_rt_family ON refresh_tokens(family);

CREATE TABLE mfa_secrets (
  user_id        UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  secret         TEXT NOT NULL,
  recovery_codes JSONB NOT NULL DEFAULT '[]'::jsonb,
  enabled_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID REFERENCES tenants(id) ON DELETE SET NULL,
  actor_id    UUID,
  action      VARCHAR(120) NOT NULL,
  resource    VARCHAR(120) NOT NULL,
  resource_id VARCHAR(120),
  metadata    JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip          VARCHAR(64),
  user_agent  VARCHAR(512),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_tenant_time ON audit_logs(tenant_id, created_at DESC);
CREATE INDEX idx_audit_actor       ON audit_logs(actor_id);

-- ============================================================================
-- Row-Level Security
-- Strategy: a session GUC `app.tenant_id` is set per transaction. Every
-- business table (tenant-scoped) has a policy that filters by it. A bypass
-- GUC `app.bypass_rls` lets super-admin operations opt out, logged separately.
-- ============================================================================

CREATE OR REPLACE FUNCTION app_current_tenant() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('app.tenant_id', true), '')::uuid
$$ LANGUAGE SQL STABLE;

CREATE OR REPLACE FUNCTION app_rls_bypass() RETURNS boolean AS $$
  SELECT COALESCE(current_setting('app.bypass_rls', true) = 'on', false)
$$ LANGUAGE SQL STABLE;

-- ---- Apply RLS to tenant-scoped business tables ----
ALTER TABLE tenant_memberships ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_select ON tenant_memberships FOR SELECT
  USING (app_rls_bypass() OR tenant_id = app_current_tenant());
CREATE POLICY tenant_isolation_modify ON tenant_memberships FOR ALL
  USING (app_rls_bypass() OR tenant_id = app_current_tenant())
  WITH CHECK (app_rls_bypass() OR tenant_id = app_current_tenant());

ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_select ON stores FOR SELECT
  USING (app_rls_bypass() OR tenant_id = app_current_tenant());
CREATE POLICY tenant_isolation_modify ON stores FOR ALL
  USING (app_rls_bypass() OR tenant_id = app_current_tenant())
  WITH CHECK (app_rls_bypass() OR tenant_id = app_current_tenant());

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_select ON audit_logs FOR SELECT
  USING (app_rls_bypass() OR tenant_id = app_current_tenant());
CREATE POLICY tenant_isolation_insert ON audit_logs FOR INSERT
  WITH CHECK (app_rls_bypass() OR tenant_id = app_current_tenant());

-- ---- Auth artifacts: scoped via the owning user, not tenant.
-- Not RLS-enabled; access mediated by the application layer (the only place
-- they're queried). This is documented in CLAUDE.md.
