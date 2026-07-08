-- Phase 13: Order Management — Invoices, Fulfillment Tracking, Delivery

-- 1. Extend order_status enum
ALTER TYPE "order_status" ADD VALUE IF NOT EXISTS 'shipped' BEFORE 'delivered';
ALTER TYPE "order_status" ADD VALUE IF NOT EXISTS 'out_for_delivery' BEFORE 'delivered';

-- 2. Extend fulfillment_status enum
ALTER TYPE "fulfillment_status" ADD VALUE IF NOT EXISTS 'shipped';
ALTER TYPE "fulfillment_status" ADD VALUE IF NOT EXISTS 'delivered';

-- 3. Extend fulfillments table with shipping timestamps
ALTER TABLE "fulfillments"
  ADD COLUMN IF NOT EXISTS "shipped_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "delivered_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "estimated_delivery_date" DATE;

-- 4. Create order_invoices table
CREATE TABLE IF NOT EXISTS "order_invoices" (
  "id"             UUID        NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id"      UUID        NOT NULL,
  "store_id"       UUID        NOT NULL,
  "order_id"       UUID        NOT NULL,
  "invoice_number" VARCHAR(80) NOT NULL,
  "status"         VARCHAR(40) NOT NULL DEFAULT 'draft',
  "notes"          TEXT,
  "issued_at"      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "due_at"         TIMESTAMPTZ,
  "created_at"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT "order_invoices_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "order_invoices_store_id_invoice_number_key" UNIQUE ("store_id", "invoice_number"),
  CONSTRAINT "order_invoices_order_id_fkey"  FOREIGN KEY ("order_id")  REFERENCES "orders"("id")  ON DELETE CASCADE,
  CONSTRAINT "order_invoices_store_id_fkey"  FOREIGN KEY ("store_id")  REFERENCES "stores"("id")  ON DELETE CASCADE,
  CONSTRAINT "order_invoices_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "order_invoices_tenant_id_idx" ON "order_invoices"("tenant_id");
CREATE INDEX IF NOT EXISTS "order_invoices_order_id_idx"  ON "order_invoices"("order_id");

-- 5. Row-Level Security on order_invoices
ALTER TABLE "order_invoices" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation" ON "order_invoices"
  USING (tenant_id::text = current_setting('app.tenant_id', TRUE));
