-- CreateEnum
CREATE TYPE "domain_ssl_status" AS ENUM ('pending', 'provisioning', 'active', 'failed');

-- AlterTable
ALTER TABLE "stores" ADD COLUMN     "languages" JSONB NOT NULL DEFAULT '[]';

-- CreateTable
CREATE TABLE "team_invitations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenant_id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "role" "tenant_membership_role" NOT NULL,
    "invited_by" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "accepted_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "team_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "domains" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "store_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "domain" VARCHAR(253) NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "ssl_status" "domain_ssl_status" NOT NULL DEFAULT 'pending',
    "verified_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "domains_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "team_invitations_tenant_id_idx" ON "team_invitations"("tenant_id");

-- CreateIndex
CREATE INDEX "team_invitations_token_hash_idx" ON "team_invitations"("token_hash");

-- CreateIndex
CREATE INDEX "team_invitations_invited_by_idx" ON "team_invitations"("invited_by");

-- CreateIndex
CREATE UNIQUE INDEX "team_invitations_tenant_id_email_key" ON "team_invitations"("tenant_id", "email");

-- CreateIndex
CREATE UNIQUE INDEX "domains_domain_key" ON "domains"("domain");

-- CreateIndex
CREATE INDEX "domains_store_id_idx" ON "domains"("store_id");

-- CreateIndex
CREATE INDEX "domains_tenant_id_idx" ON "domains"("tenant_id");

-- AddForeignKey
ALTER TABLE "team_invitations" ADD CONSTRAINT "team_invitations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "team_invitations" ADD CONSTRAINT "team_invitations_invited_by_fkey" FOREIGN KEY ("invited_by") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "domains" ADD CONSTRAINT "domains_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "domains" ADD CONSTRAINT "domains_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================================
-- Row-Level Security
-- Both new business tables carry tenant_id and must be isolated by the same
-- app_current_tenant() / app_rls_bypass() helpers installed in the init
-- migration. Two policies per table: SELECT and ALL (INSERT/UPDATE/DELETE).
-- ============================================================================

-- team_invitations RLS
ALTER TABLE "team_invitations" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_select ON "team_invitations" FOR SELECT
  USING (app_rls_bypass() OR tenant_id = app_current_tenant());
CREATE POLICY tenant_isolation_modify ON "team_invitations" FOR ALL
  USING (app_rls_bypass() OR tenant_id = app_current_tenant())
  WITH CHECK (app_rls_bypass() OR tenant_id = app_current_tenant());

-- domains RLS
ALTER TABLE "domains" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_select ON "domains" FOR SELECT
  USING (app_rls_bypass() OR tenant_id = app_current_tenant());
CREATE POLICY tenant_isolation_modify ON "domains" FOR ALL
  USING (app_rls_bypass() OR tenant_id = app_current_tenant())
  WITH CHECK (app_rls_bypass() OR tenant_id = app_current_tenant());
