-- Phase 14: Customer Accounts — auth, sessions, email verification

-- 1. Add email_verified_at to customers
ALTER TABLE "customers"
  ADD COLUMN IF NOT EXISTS "email_verified_at" TIMESTAMPTZ;

-- 2. Create customer_auth table
CREATE TABLE IF NOT EXISTS "customer_auth" (
  "id"            UUID        NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id"     UUID        NOT NULL,
  "store_id"      UUID        NOT NULL,
  "customer_id"   UUID        NOT NULL,
  "password_hash" VARCHAR(320) NOT NULL,
  "reset_token"   VARCHAR(160),
  "reset_expires" TIMESTAMPTZ,
  "created_at"    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at"    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT "customer_auth_pkey"        PRIMARY KEY ("id"),
  CONSTRAINT "customer_auth_customer_id_key" UNIQUE ("customer_id"),
  CONSTRAINT "customer_auth_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "customer_auth_tenant_id_idx" ON "customer_auth"("tenant_id");
CREATE INDEX IF NOT EXISTS "customer_auth_store_id_idx"  ON "customer_auth"("store_id");

ALTER TABLE "customer_auth" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON "customer_auth"
  USING (tenant_id::text = current_setting('app.tenant_id', TRUE));

-- 3. Create customer_sessions table
CREATE TABLE IF NOT EXISTS "customer_sessions" (
  "id"          UUID        NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id"   UUID        NOT NULL,
  "store_id"    UUID        NOT NULL,
  "customer_id" UUID        NOT NULL,
  "token_hash"  VARCHAR(320) NOT NULL,
  "expires_at"  TIMESTAMPTZ NOT NULL,
  "created_at"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT "customer_sessions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "customer_sessions_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "customer_sessions_customer_id_idx" ON "customer_sessions"("customer_id");
CREATE INDEX IF NOT EXISTS "customer_sessions_token_hash_idx"  ON "customer_sessions"("token_hash");
CREATE INDEX IF NOT EXISTS "customer_sessions_tenant_id_idx"   ON "customer_sessions"("tenant_id");

ALTER TABLE "customer_sessions" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON "customer_sessions"
  USING (tenant_id::text = current_setting('app.tenant_id', TRUE));
