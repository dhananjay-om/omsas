-- Phase 16: Coupons & Discounts
-- Extends existing discount_codes table + adds junction/usage tables

-- 1. New enums
CREATE TYPE "discount_application" AS ENUM ('automatic', 'code');
CREATE TYPE "discount_scope"       AS ENUM ('order', 'products', 'collections');

-- 2. Extend discount_codes table
ALTER TABLE "discount_codes"
  ADD COLUMN IF NOT EXISTS "title"              VARCHAR(120),
  ADD COLUMN IF NOT EXISTS "description"        VARCHAR(500),
  ADD COLUMN IF NOT EXISTS "application"        discount_application NOT NULL DEFAULT 'code',
  ADD COLUMN IF NOT EXISTS "scope"              discount_scope       NOT NULL DEFAULT 'order',
  ADD COLUMN IF NOT EXISTS "per_customer_limit" INTEGER              DEFAULT 1;

-- Make code nullable (automatic discounts have no code)
ALTER TABLE "discount_codes" ALTER COLUMN "code" DROP NOT NULL;

-- Make starts_at nullable (open-ended discounts)
ALTER TABLE "discount_codes" ALTER COLUMN "starts_at" DROP NOT NULL;

-- Backfill title from code for existing rows
UPDATE "discount_codes" SET "title" = COALESCE(code, 'Discount') WHERE title IS NULL;

-- Now make title NOT NULL
ALTER TABLE "discount_codes" ALTER COLUMN "title" SET NOT NULL;

-- 3. discount_products — junction for product-scoped discounts
CREATE TABLE IF NOT EXISTS "discount_products" (
  "id"          UUID    NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id"   UUID    NOT NULL,
  "discount_id" UUID    NOT NULL,
  "product_id"  UUID    NOT NULL,

  CONSTRAINT "discount_products_pkey"                PRIMARY KEY ("id"),
  CONSTRAINT "discount_products_discount_id_fkey"    FOREIGN KEY ("discount_id") REFERENCES "discount_codes"("id") ON DELETE CASCADE,
  CONSTRAINT "discount_products_product_id_fkey"     FOREIGN KEY ("product_id")  REFERENCES "products"("id")       ON DELETE CASCADE,
  CONSTRAINT "discount_products_discount_product_uq" UNIQUE ("discount_id", "product_id")
);

CREATE INDEX IF NOT EXISTS "discount_products_tenant_id_idx"   ON "discount_products"("tenant_id");
CREATE INDEX IF NOT EXISTS "discount_products_discount_id_idx" ON "discount_products"("discount_id");

ALTER TABLE "discount_products" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON "discount_products"
  USING (tenant_id::text = current_setting('app.tenant_id', TRUE));

-- 4. discount_collections — junction for collection-scoped discounts
CREATE TABLE IF NOT EXISTS "discount_collections" (
  "id"            UUID    NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id"     UUID    NOT NULL,
  "discount_id"   UUID    NOT NULL,
  "collection_id" UUID    NOT NULL,

  CONSTRAINT "discount_collections_pkey"                   PRIMARY KEY ("id"),
  CONSTRAINT "discount_collections_discount_id_fkey"       FOREIGN KEY ("discount_id")   REFERENCES "discount_codes"("id")  ON DELETE CASCADE,
  CONSTRAINT "discount_collections_collection_id_fkey"     FOREIGN KEY ("collection_id") REFERENCES "collections"("id")     ON DELETE CASCADE,
  CONSTRAINT "discount_collections_discount_collection_uq" UNIQUE ("discount_id", "collection_id")
);

CREATE INDEX IF NOT EXISTS "discount_collections_tenant_id_idx"   ON "discount_collections"("tenant_id");
CREATE INDEX IF NOT EXISTS "discount_collections_discount_id_idx" ON "discount_collections"("discount_id");

ALTER TABLE "discount_collections" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON "discount_collections"
  USING (tenant_id::text = current_setting('app.tenant_id', TRUE));

-- 5. discount_usages — tracks per-order usage for limits enforcement
CREATE TABLE IF NOT EXISTS "discount_usages" (
  "id"           UUID          NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id"    UUID          NOT NULL,
  "discount_id"  UUID          NOT NULL,
  "order_id"     UUID          NOT NULL,
  "customer_id"  UUID,
  "amount_saved" NUMERIC(12,2) NOT NULL DEFAULT 0,
  "created_at"   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  CONSTRAINT "discount_usages_pkey"           PRIMARY KEY ("id"),
  CONSTRAINT "discount_usages_discount_fkey"  FOREIGN KEY ("discount_id") REFERENCES "discount_codes"("id") ON DELETE CASCADE,
  CONSTRAINT "discount_usages_order_fkey"     FOREIGN KEY ("order_id")    REFERENCES "orders"("id")         ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "discount_usages_tenant_id_idx"   ON "discount_usages"("tenant_id");
CREATE INDEX IF NOT EXISTS "discount_usages_discount_id_idx" ON "discount_usages"("discount_id");
CREATE INDEX IF NOT EXISTS "discount_usages_customer_id_idx" ON "discount_usages"("customer_id");
CREATE INDEX IF NOT EXISTS "discount_usages_order_id_idx"    ON "discount_usages"("order_id");

ALTER TABLE "discount_usages" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON "discount_usages"
  USING (tenant_id::text = current_setting('app.tenant_id', TRUE));

-- 6. Add discount_id FK to orders (soft link — no hard FK to avoid cascade complexity)
ALTER TABLE "orders"
  ADD COLUMN IF NOT EXISTS "discount_id" UUID;

CREATE INDEX IF NOT EXISTS "orders_discount_id_idx" ON "orders"("discount_id");
