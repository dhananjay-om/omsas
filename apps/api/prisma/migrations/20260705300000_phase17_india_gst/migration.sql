-- Phase 17: India GST Tax System

-- 1. tax_rates — HSN code → GST slab registry (create before tax_configs for FK)
CREATE TABLE IF NOT EXISTS "tax_rates" (
  "id"          UUID            NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id"   UUID            NOT NULL,
  "store_id"    UUID            NOT NULL,
  "name"        VARCHAR(120)    NOT NULL,
  "hsn_code"    VARCHAR(8)      NOT NULL,
  "rate"        NUMERIC(5,2)    NOT NULL,
  "is_default"  BOOLEAN         NOT NULL DEFAULT false,
  "created_at"  TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  "updated_at"  TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

  CONSTRAINT "tax_rates_pkey"           PRIMARY KEY ("id"),
  CONSTRAINT "tax_rates_store_fkey"     FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE,
  CONSTRAINT "tax_rates_tenant_fkey"    FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE,
  CONSTRAINT "tax_rates_store_hsn_uq"  UNIQUE ("store_id", "hsn_code")
);

CREATE INDEX IF NOT EXISTS "tax_rates_tenant_id_idx" ON "tax_rates"("tenant_id");
CREATE INDEX IF NOT EXISTS "tax_rates_store_id_idx"  ON "tax_rates"("store_id");

ALTER TABLE "tax_rates" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON "tax_rates"
  USING (tenant_id::text = current_setting('app.tenant_id', TRUE));

-- 2. tax_configs — per-store GST registration + preferences
CREATE TABLE IF NOT EXISTS "tax_configs" (
  "id"                    UUID         NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id"             UUID         NOT NULL,
  "store_id"              UUID         NOT NULL,
  "gstin"                 VARCHAR(15),
  "legal_name"            VARCHAR(200),
  "origin_state_code"     VARCHAR(2)   NOT NULL DEFAULT 'MH',
  "is_composition"        BOOLEAN      NOT NULL DEFAULT false,
  "composition_rate"      NUMERIC(5,2),
  "prices_include_tax"    BOOLEAN      NOT NULL DEFAULT false,
  "show_tax_on_storefront" BOOLEAN     NOT NULL DEFAULT true,
  "created_at"            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  "updated_at"            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  CONSTRAINT "tax_configs_pkey"        PRIMARY KEY ("id"),
  CONSTRAINT "tax_configs_store_uq"    UNIQUE ("store_id"),
  CONSTRAINT "tax_configs_store_fkey"  FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE,
  CONSTRAINT "tax_configs_tenant_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "tax_configs_tenant_id_idx" ON "tax_configs"("tenant_id");

ALTER TABLE "tax_configs" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON "tax_configs"
  USING (tenant_id::text = current_setting('app.tenant_id', TRUE));

-- 3. Add tax columns to products
ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "tax_rate_id"  UUID    REFERENCES "tax_rates"("id") ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS "is_tax_exempt" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS "products_tax_rate_id_idx" ON "products"("tax_rate_id");

-- 4. Add tax snapshot columns to order_line_items
ALTER TABLE "order_line_items"
  ADD COLUMN IF NOT EXISTS "hsn_code"       VARCHAR(8),
  ADD COLUMN IF NOT EXISTS "tax_rate"       NUMERIC(5,2)  NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "taxable_amount" NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "cgst_amount"    NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "sgst_amount"    NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "igst_amount"    NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "tax_amount"     NUMERIC(12,2) NOT NULL DEFAULT 0;

-- 5. Add tax totals + type to orders
ALTER TABLE "orders"
  ADD COLUMN IF NOT EXISTS "tax_type"    VARCHAR(10),
  ADD COLUMN IF NOT EXISTS "buyer_gstin" VARCHAR(15),
  ADD COLUMN IF NOT EXISTS "cgst_total"  NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "sgst_total"  NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "igst_total"  NUMERIC(12,2) NOT NULL DEFAULT 0;

-- 6. Seed standard GST rates reference data (global, store-agnostic lookup)
-- We store these in a separate static table for the Indian states reference
CREATE TABLE IF NOT EXISTS "indian_states" (
  "code" VARCHAR(2)   NOT NULL,
  "name" VARCHAR(80)  NOT NULL,
  "gstin_prefix" VARCHAR(2) NOT NULL,
  CONSTRAINT "indian_states_pkey" PRIMARY KEY ("code")
);

INSERT INTO "indian_states" ("code", "name", "gstin_prefix") VALUES
  ('AN', 'Andaman and Nicobar Islands', '35'),
  ('AP', 'Andhra Pradesh', '37'),
  ('AR', 'Arunachal Pradesh', '12'),
  ('AS', 'Assam', '18'),
  ('BR', 'Bihar', '10'),
  ('CH', 'Chandigarh', '04'),
  ('CG', 'Chhattisgarh', '22'),
  ('DH', 'Dadra and Nagar Haveli and Daman & Diu', '26'),
  ('DL', 'Delhi', '07'),
  ('GA', 'Goa', '30'),
  ('GJ', 'Gujarat', '24'),
  ('HR', 'Haryana', '06'),
  ('HP', 'Himachal Pradesh', '02'),
  ('JK', 'Jammu and Kashmir', '01'),
  ('JH', 'Jharkhand', '20'),
  ('KA', 'Karnataka', '29'),
  ('KL', 'Kerala', '32'),
  ('LA', 'Ladakh', '38'),
  ('LD', 'Lakshadweep', '31'),
  ('MP', 'Madhya Pradesh', '23'),
  ('MH', 'Maharashtra', '27'),
  ('MN', 'Manipur', '14'),
  ('ML', 'Meghalaya', '17'),
  ('MZ', 'Mizoram', '15'),
  ('NL', 'Nagaland', '13'),
  ('OD', 'Odisha', '21'),
  ('PY', 'Puducherry', '34'),
  ('PB', 'Punjab', '03'),
  ('RJ', 'Rajasthan', '08'),
  ('SK', 'Sikkim', '11'),
  ('TN', 'Tamil Nadu', '33'),
  ('TS', 'Telangana', '36'),
  ('TR', 'Tripura', '16'),
  ('UP', 'Uttar Pradesh', '09'),
  ('UK', 'Uttarakhand', '05'),
  ('WB', 'West Bengal', '19')
ON CONFLICT ("code") DO NOTHING;
