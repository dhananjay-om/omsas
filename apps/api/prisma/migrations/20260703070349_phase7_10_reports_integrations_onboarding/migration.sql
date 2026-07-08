-- DropIndex
DROP INDEX "billing_invoices_metadata_gin_idx";

-- DropIndex
DROP INDEX "blog_posts_tags_gin_idx";

-- DropIndex
DROP INDEX "carts_metadata_gin_idx";

-- DropIndex
DROP INDEX "collections_rules_gin_idx";

-- DropIndex
DROP INDEX "customers_tags_gin_idx";

-- DropIndex
DROP INDEX "discount_codes_applies_to_gin_idx";

-- DropIndex
DROP INDEX "orders_metadata_gin_idx";

-- DropIndex
DROP INDEX "orders_tags_gin_idx";

-- DropIndex
DROP INDEX "payment_intents_gateway_response_gin_idx";

-- DropIndex
DROP INDEX "products_metadata_gin_idx";

-- DropIndex
DROP INDEX "products_tags_gin_idx";

-- DropIndex
DROP INDEX "subscription_plans_features_gin_idx";

-- DropIndex
DROP INDEX "theme_settings_settings_gin_idx";

-- CreateTable
CREATE TABLE "report_snapshots" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenant_id" UUID NOT NULL,
    "store_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "metric" VARCHAR(80) NOT NULL,
    "value" DECIMAL(16,4) NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_endpoints" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenant_id" UUID NOT NULL,
    "store_id" UUID NOT NULL,
    "url" TEXT NOT NULL,
    "events" JSONB NOT NULL DEFAULT '[]',
    "secret" VARCHAR(160) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "webhook_endpoints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_deliveries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "webhook_endpoint_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "event_type" VARCHAR(80) NOT NULL,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "response_status" INTEGER,
    "response_body" TEXT,
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "next_retry_at" TIMESTAMPTZ,
    "delivered_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "webhook_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_zones" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenant_id" UUID NOT NULL,
    "store_id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "countries" JSONB NOT NULL DEFAULT '[]',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "shipping_zones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_rates" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "zone_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "carrier" VARCHAR(80) NOT NULL DEFAULT 'custom',
    "price" DECIMAL(10,2) NOT NULL,
    "min_weight" DECIMAL(10,3),
    "max_weight" DECIMAL(10,3),
    "min_order_amount" DECIMAL(10,2),
    "estimated_days" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipping_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_campaigns" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenant_id" UUID NOT NULL,
    "store_id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "subject" VARCHAR(320) NOT NULL,
    "body_html" TEXT NOT NULL,
    "status" VARCHAR(40) NOT NULL DEFAULT 'draft',
    "recipient_filter" JSONB NOT NULL DEFAULT '{}',
    "scheduled_at" TIMESTAMPTZ,
    "sent_at" TIMESTAMPTZ,
    "sent_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "email_campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "onboarding_steps" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenant_id" UUID NOT NULL,
    "step_key" VARCHAR(80) NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "completed_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "onboarding_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_tickets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenant_id" UUID NOT NULL,
    "subject" VARCHAR(320) NOT NULL,
    "body" TEXT NOT NULL,
    "status" VARCHAR(40) NOT NULL DEFAULT 'open',
    "priority" VARCHAR(20) NOT NULL DEFAULT 'medium',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_snapshots_tenant_id_idx" ON "report_snapshots"("tenant_id");

-- CreateIndex
CREATE INDEX "report_snapshots_store_id_metric_idx" ON "report_snapshots"("store_id", "metric");

-- CreateIndex
CREATE UNIQUE INDEX "report_snapshots_store_id_date_metric_key" ON "report_snapshots"("store_id", "date", "metric");

-- CreateIndex
CREATE INDEX "webhook_endpoints_tenant_id_idx" ON "webhook_endpoints"("tenant_id");

-- CreateIndex
CREATE INDEX "webhook_endpoints_store_id_idx" ON "webhook_endpoints"("store_id");

-- CreateIndex
CREATE INDEX "webhook_deliveries_webhook_endpoint_id_idx" ON "webhook_deliveries"("webhook_endpoint_id");

-- CreateIndex
CREATE INDEX "webhook_deliveries_tenant_id_idx" ON "webhook_deliveries"("tenant_id");

-- CreateIndex
CREATE INDEX "webhook_deliveries_status_next_retry_at_idx" ON "webhook_deliveries"("status", "next_retry_at");

-- CreateIndex
CREATE INDEX "shipping_zones_tenant_id_idx" ON "shipping_zones"("tenant_id");

-- CreateIndex
CREATE INDEX "shipping_zones_store_id_idx" ON "shipping_zones"("store_id");

-- CreateIndex
CREATE INDEX "shipping_rates_zone_id_idx" ON "shipping_rates"("zone_id");

-- CreateIndex
CREATE INDEX "shipping_rates_tenant_id_idx" ON "shipping_rates"("tenant_id");

-- CreateIndex
CREATE INDEX "email_campaigns_tenant_id_idx" ON "email_campaigns"("tenant_id");

-- CreateIndex
CREATE INDEX "email_campaigns_store_id_idx" ON "email_campaigns"("store_id");

-- CreateIndex
CREATE INDEX "onboarding_steps_tenant_id_idx" ON "onboarding_steps"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "onboarding_steps_tenant_id_step_key_key" ON "onboarding_steps"("tenant_id", "step_key");

-- CreateIndex
CREATE INDEX "support_tickets_tenant_id_idx" ON "support_tickets"("tenant_id");

-- CreateIndex
CREATE INDEX "support_tickets_status_idx" ON "support_tickets"("status");

-- AddForeignKey
ALTER TABLE "report_snapshots" ADD CONSTRAINT "report_snapshots_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_snapshots" ADD CONSTRAINT "report_snapshots_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_endpoints" ADD CONSTRAINT "webhook_endpoints_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_endpoints" ADD CONSTRAINT "webhook_endpoints_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_deliveries" ADD CONSTRAINT "webhook_deliveries_webhook_endpoint_id_fkey" FOREIGN KEY ("webhook_endpoint_id") REFERENCES "webhook_endpoints"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_zones" ADD CONSTRAINT "shipping_zones_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_zones" ADD CONSTRAINT "shipping_zones_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_rates" ADD CONSTRAINT "shipping_rates_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "shipping_zones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_campaigns" ADD CONSTRAINT "email_campaigns_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_campaigns" ADD CONSTRAINT "email_campaigns_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_steps" ADD CONSTRAINT "onboarding_steps_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================================
-- GIN indexes for JSONB columns
-- Prisma shadow-DB diff drops the hand-crafted GIN indexes at the top of this
-- migration because they are outside the Prisma schema model. Re-create them
-- all here (existing tables) and add new ones for Phase 7-10 tables.
-- ============================================================================

-- Phase 3 — restored
CREATE INDEX "products_tags_gin_idx"      ON "products" USING GIN ("tags");
CREATE INDEX "products_metadata_gin_idx"  ON "products" USING GIN ("metadata");
CREATE INDEX "collections_rules_gin_idx"  ON "collections" USING GIN ("rules");

-- Phase 4 — Orders & Fulfillment
CREATE INDEX "customers_tags_gin_idx"            ON "customers"      USING GIN ("tags");
CREATE INDEX "orders_tags_gin_idx"               ON "orders"         USING GIN ("tags");
CREATE INDEX "orders_metadata_gin_idx"           ON "orders"         USING GIN ("metadata");
CREATE INDEX "carts_metadata_gin_idx"            ON "carts"          USING GIN ("metadata");
CREATE INDEX "discount_codes_applies_to_gin_idx" ON "discount_codes" USING GIN ("applies_to_ids");

-- Phase 5 — Payments & Billing
CREATE INDEX "subscription_plans_features_gin_idx"      ON "subscription_plans" USING GIN ("features");
CREATE INDEX "payment_intents_gateway_response_gin_idx" ON "payment_intents"    USING GIN ("gateway_response");
CREATE INDEX "billing_invoices_metadata_gin_idx"        ON "billing_invoices"   USING GIN ("metadata");

-- Phase 6 — CMS
CREATE INDEX "blog_posts_tags_gin_idx"         ON "blog_posts"     USING GIN ("tags");
CREATE INDEX "theme_settings_settings_gin_idx" ON "theme_settings" USING GIN ("settings");

-- Phase 7 — Reports
CREATE INDEX "report_snapshots_metadata_gin_idx" ON "report_snapshots" USING GIN ("metadata");

-- Phase 8 — Integrations & Marketing
CREATE INDEX "webhook_endpoints_events_gin_idx"          ON "webhook_endpoints" USING GIN ("events");
CREATE INDEX "webhook_deliveries_payload_gin_idx"        ON "webhook_deliveries" USING GIN ("payload");
CREATE INDEX "shipping_zones_countries_gin_idx"          ON "shipping_zones"    USING GIN ("countries");
CREATE INDEX "email_campaigns_recipient_filter_gin_idx"  ON "email_campaigns"   USING GIN ("recipient_filter");

-- ============================================================================
-- Full-text search indexes
-- ============================================================================

-- Phase 10 — support_tickets: subject + body
CREATE INDEX "support_tickets_fts_idx" ON "support_tickets"
  USING GIN (to_tsvector('simple', coalesce("subject", '') || ' ' || coalesce("body", '')));

-- ============================================================================
-- Row-Level Security — Phase 7 tables
-- ============================================================================

-- report_snapshots
ALTER TABLE "report_snapshots" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_select ON "report_snapshots" FOR SELECT
  USING (app_rls_bypass() OR tenant_id = app_current_tenant());
CREATE POLICY tenant_isolation_modify ON "report_snapshots" FOR ALL
  USING (app_rls_bypass() OR tenant_id = app_current_tenant())
  WITH CHECK (app_rls_bypass() OR tenant_id = app_current_tenant());

-- ============================================================================
-- Row-Level Security — Phase 8 tables
-- Skipped tables (accessed only via parent with cascading deletes):
--   webhook_deliveries, shipping_rates
-- ============================================================================

-- webhook_endpoints
ALTER TABLE "webhook_endpoints" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_select ON "webhook_endpoints" FOR SELECT
  USING (app_rls_bypass() OR tenant_id = app_current_tenant());
CREATE POLICY tenant_isolation_modify ON "webhook_endpoints" FOR ALL
  USING (app_rls_bypass() OR tenant_id = app_current_tenant())
  WITH CHECK (app_rls_bypass() OR tenant_id = app_current_tenant());

-- shipping_zones
ALTER TABLE "shipping_zones" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_select ON "shipping_zones" FOR SELECT
  USING (app_rls_bypass() OR tenant_id = app_current_tenant());
CREATE POLICY tenant_isolation_modify ON "shipping_zones" FOR ALL
  USING (app_rls_bypass() OR tenant_id = app_current_tenant())
  WITH CHECK (app_rls_bypass() OR tenant_id = app_current_tenant());

-- email_campaigns
ALTER TABLE "email_campaigns" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_select ON "email_campaigns" FOR SELECT
  USING (app_rls_bypass() OR tenant_id = app_current_tenant());
CREATE POLICY tenant_isolation_modify ON "email_campaigns" FOR ALL
  USING (app_rls_bypass() OR tenant_id = app_current_tenant())
  WITH CHECK (app_rls_bypass() OR tenant_id = app_current_tenant());

-- ============================================================================
-- Row-Level Security — Phase 10 tables
-- ============================================================================

-- onboarding_steps
ALTER TABLE "onboarding_steps" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_select ON "onboarding_steps" FOR SELECT
  USING (app_rls_bypass() OR tenant_id = app_current_tenant());
CREATE POLICY tenant_isolation_modify ON "onboarding_steps" FOR ALL
  USING (app_rls_bypass() OR tenant_id = app_current_tenant())
  WITH CHECK (app_rls_bypass() OR tenant_id = app_current_tenant());

-- support_tickets
ALTER TABLE "support_tickets" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_select ON "support_tickets" FOR SELECT
  USING (app_rls_bypass() OR tenant_id = app_current_tenant());
CREATE POLICY tenant_isolation_modify ON "support_tickets" FOR ALL
  USING (app_rls_bypass() OR tenant_id = app_current_tenant())
  WITH CHECK (app_rls_bypass() OR tenant_id = app_current_tenant());
