-- CreateTable
CREATE TABLE "themes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "thumbnail_url" TEXT,
    "preview_url" TEXT,
    "version" VARCHAR(20) NOT NULL DEFAULT '1.0.0',
    "config_schema" JSONB NOT NULL DEFAULT '{}',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "themes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "store_themes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "store_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "theme_id" UUID NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "customizations" JSONB NOT NULL DEFAULT '{}',
    "published_customizations" JSONB NOT NULL DEFAULT '{}',
    "installed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "published_at" TIMESTAMPTZ(6),
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "store_themes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "themes_slug_key" ON "themes"("slug");

-- CreateIndex
CREATE INDEX "store_themes_tenant_id_idx" ON "store_themes"("tenant_id");

-- CreateIndex
CREATE INDEX "store_themes_store_id_idx" ON "store_themes"("store_id");

-- CreateIndex
CREATE UNIQUE INDEX "store_themes_store_id_theme_id_key" ON "store_themes"("store_id", "theme_id");

-- AddForeignKey
ALTER TABLE "store_themes" ADD CONSTRAINT "store_themes_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_themes" ADD CONSTRAINT "store_themes_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_themes" ADD CONSTRAINT "store_themes_theme_id_fkey" FOREIGN KEY ("theme_id") REFERENCES "themes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================================
-- Partial unique index: at most one active theme per store
-- A regular unique index cannot express this conditional constraint;
-- a partial index enforces it cheaply with zero overhead on inactive rows.
-- ============================================================================

CREATE UNIQUE INDEX "store_themes_one_active_per_store"
    ON "store_themes" ("store_id")
    WHERE is_active = true;

-- ============================================================================
-- GIN indexes for JSONB columns on store_themes
-- Section 11 mandates GIN for all JSONB columns.
-- customizations     — queried by the storefront renderer to build the theme.
-- published_customizations — the immutable live snapshot; also storefront-read.
-- ============================================================================

CREATE INDEX "store_themes_customizations_gin_idx"
    ON "store_themes" USING GIN ("customizations");

CREATE INDEX "store_themes_published_customizations_gin_idx"
    ON "store_themes" USING GIN ("published_customizations");

-- ============================================================================
-- Row-Level Security
-- themes        — platform-global catalog; intentionally NO RLS so all tenants
--                 can read available themes without a tenant context.
-- store_themes  — tenant-scoped; full RLS enforced.
-- ============================================================================

ALTER TABLE "store_themes" ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_select ON "store_themes" FOR SELECT
    USING (app_rls_bypass() OR tenant_id = app_current_tenant());

CREATE POLICY tenant_isolation_modify ON "store_themes" FOR ALL
    USING (app_rls_bypass() OR tenant_id = app_current_tenant())
    WITH CHECK (app_rls_bypass() OR tenant_id = app_current_tenant());

-- ============================================================================
-- Seed: 3 built-in platform themes
-- These rows are owned by the platform (no tenant_id) and are always present.
-- Merchants reference them via store_themes.theme_id.
-- ============================================================================

INSERT INTO "themes" ("id", "slug", "name", "description", "version", "is_default", "is_active", "config_schema", "created_at", "updated_at") VALUES
(
  gen_random_uuid(),
  'minimal',
  'Minimal',
  'Clean, whitespace-heavy design. Perfect for tech, beauty, and jewelry brands.',
  '1.0.0',
  true,
  true,
  '{"colors":{"primary":{"type":"color","default":"#111111","label":"Primary"},"accent":{"type":"color","default":"#3b82f6","label":"Accent"},"background":{"type":"color","default":"#ffffff","label":"Background"},"text":{"type":"color","default":"#111111","label":"Body text"},"muted":{"type":"color","default":"#6b7280","label":"Muted text"}},"typography":{"heading_font":{"type":"select","default":"Inter","label":"Heading font","options":["Inter","Playfair Display","Montserrat","Poppins","Raleway"]},"body_font":{"type":"select","default":"Inter","label":"Body font","options":["Inter","Georgia","Lato","Open Sans","Source Sans Pro"]},"base_size":{"type":"select","default":"16px","label":"Base font size","options":["14px","16px","18px"]}},"layout":{"max_width":{"type":"select","default":"1280px","label":"Max width","options":["1024px","1280px","1440px","full"]},"header_style":{"type":"select","default":"sticky","label":"Header style","options":["sticky","static","transparent"]},"product_grid_columns":{"type":"select","default":"3","label":"Product grid columns","options":["2","3","4"]},"show_breadcrumbs":{"type":"boolean","default":true,"label":"Show breadcrumbs"}},"content":{"hero_title":{"type":"text","default":"Welcome to our store","label":"Hero title"},"hero_subtitle":{"type":"text","default":"Discover our latest collection","label":"Hero subtitle"},"hero_button_text":{"type":"text","default":"Shop Now","label":"Hero button text"}}}',
  NOW(),
  NOW()
),
(
  gen_random_uuid(),
  'bold',
  'Bold',
  'Full-width hero sections, vibrant accent colors, and large CTAs. Ideal for fashion and lifestyle brands.',
  '1.0.0',
  true,
  true,
  '{"colors":{"primary":{"type":"color","default":"#000000","label":"Primary"},"accent":{"type":"color","default":"#ef4444","label":"Accent"},"background":{"type":"color","default":"#ffffff","label":"Background"},"text":{"type":"color","default":"#000000","label":"Body text"},"muted":{"type":"color","default":"#6b7280","label":"Muted text"}},"typography":{"heading_font":{"type":"select","default":"Montserrat","label":"Heading font","options":["Inter","Playfair Display","Montserrat","Poppins","Raleway"]},"body_font":{"type":"select","default":"Lato","label":"Body font","options":["Inter","Georgia","Lato","Open Sans","Source Sans Pro"]},"base_size":{"type":"select","default":"16px","label":"Base font size","options":["14px","16px","18px"]}},"layout":{"max_width":{"type":"select","default":"full","label":"Max width","options":["1024px","1280px","1440px","full"]},"header_style":{"type":"select","default":"transparent","label":"Header style","options":["sticky","static","transparent"]},"product_grid_columns":{"type":"select","default":"2","label":"Product grid columns","options":["2","3","4"]},"show_breadcrumbs":{"type":"boolean","default":false,"label":"Show breadcrumbs"}},"content":{"hero_title":{"type":"text","default":"New Season","label":"Hero title"},"hero_subtitle":{"type":"text","default":"Shop the latest drops","label":"Hero subtitle"},"hero_button_text":{"type":"text","default":"Explore Now","label":"Hero button text"}}}',
  NOW(),
  NOW()
),
(
  gen_random_uuid(),
  'classic',
  'Classic',
  'Traditional e-commerce layout with sidebar filters, breadcrumbs, and a familiar grid. Great for general merchandise.',
  '1.0.0',
  true,
  true,
  '{"colors":{"primary":{"type":"color","default":"#1e3a5f","label":"Primary"},"accent":{"type":"color","default":"#f59e0b","label":"Accent"},"background":{"type":"color","default":"#f9fafb","label":"Background"},"text":{"type":"color","default":"#1f2937","label":"Body text"},"muted":{"type":"color","default":"#6b7280","label":"Muted text"}},"typography":{"heading_font":{"type":"select","default":"Playfair Display","label":"Heading font","options":["Inter","Playfair Display","Montserrat","Poppins","Raleway"]},"body_font":{"type":"select","default":"Source Sans Pro","label":"Body font","options":["Inter","Georgia","Lato","Open Sans","Source Sans Pro"]},"base_size":{"type":"select","default":"16px","label":"Base font size","options":["14px","16px","18px"]}},"layout":{"max_width":{"type":"select","default":"1280px","label":"Max width","options":["1024px","1280px","1440px","full"]},"header_style":{"type":"select","default":"static","label":"Header style","options":["sticky","static","transparent"]},"product_grid_columns":{"type":"select","default":"4","label":"Product grid columns","options":["2","3","4"]},"show_breadcrumbs":{"type":"boolean","default":true,"label":"Show breadcrumbs"}},"content":{"hero_title":{"type":"text","default":"Shop Everything","label":"Hero title"},"hero_subtitle":{"type":"text","default":"Quality products at great prices","label":"Hero subtitle"},"hero_button_text":{"type":"text","default":"Browse All","label":"Hero button text"}}}',
  NOW(),
  NOW()
);
