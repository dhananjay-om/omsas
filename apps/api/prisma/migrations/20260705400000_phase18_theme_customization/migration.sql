-- Phase 18: Storefront Theme Customization

-- 1. Extend store_themes with sections config + custom CSS
ALTER TABLE "store_themes"
  ADD COLUMN IF NOT EXISTS "sections_config"  JSONB    NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS "custom_css"        TEXT,
  ADD COLUMN IF NOT EXISTS "published_css"     TEXT;

-- 2. theme_banners — hero slider slides per store_theme
CREATE TABLE IF NOT EXISTS "theme_banners" (
  "id"               UUID          NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id"        UUID          NOT NULL,
  "store_id"         UUID          NOT NULL,
  "store_theme_id"   UUID          NOT NULL,
  "image_url"        TEXT          NOT NULL,
  "mobile_image_url" TEXT,
  "title"            VARCHAR(200),
  "subtitle"         VARCHAR(400),
  "cta_text"         VARCHAR(60),
  "cta_url"          VARCHAR(500),
  "text_position"    VARCHAR(10)   NOT NULL DEFAULT 'center',
  "overlay_opacity"  NUMERIC(3,2)  NOT NULL DEFAULT 0.30,
  "position"         INTEGER       NOT NULL DEFAULT 0,
  "is_active"        BOOLEAN       NOT NULL DEFAULT true,
  "created_at"       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updated_at"       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  CONSTRAINT "theme_banners_pkey"            PRIMARY KEY ("id"),
  CONSTRAINT "theme_banners_store_theme_fk"  FOREIGN KEY ("store_theme_id") REFERENCES "store_themes"("id") ON DELETE CASCADE,
  CONSTRAINT "theme_banners_store_fk"        FOREIGN KEY ("store_id")       REFERENCES "stores"("id")       ON DELETE CASCADE,
  CONSTRAINT "theme_banners_tenant_fk"       FOREIGN KEY ("tenant_id")      REFERENCES "tenants"("id")      ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "theme_banners_store_theme_id_idx" ON "theme_banners"("store_theme_id");
CREATE INDEX IF NOT EXISTS "theme_banners_tenant_id_idx"      ON "theme_banners"("tenant_id");
CREATE INDEX IF NOT EXISTS "theme_banners_store_id_idx"       ON "theme_banners"("store_id");

ALTER TABLE "theme_banners" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON "theme_banners"
  USING (tenant_id::text = current_setting('app.tenant_id', TRUE));

-- 3. Seed 3 built-in themes (idempotent)
INSERT INTO "themes" ("slug","name","description","thumbnail_url","preview_url","version","is_default","is_active","config_schema","updated_at") VALUES
(
  'minimal',
  'Minimal',
  'Clean, modern layout with white background and Indigo accents. Perfect for any store.',
  '/themes/minimal/thumbnail.png',
  '/themes/minimal/preview',
  '1.0.0',
  true,
  true,
  '{
    "colors": {"primary":"#6366f1","secondary":"#f43f5e","accent":"#8b5cf6","background":"#ffffff","surface":"#f9fafb","text":"#111827","muted":"#6b7280","border":"#e5e7eb"},
    "typography": {"heading_font":"Inter","body_font":"Inter","base_size":"16","heading_weight":"700","body_weight":"400","letter_spacing":"0"},
    "header": {"show_announcement_bar":true,"announcement_text":"Free shipping on orders over ₹999","logo_url":null,"logo_width":140,"sticky_header":true,"show_search":true,"show_cart_count":true,"nav_layout":"horizontal"},
    "home": {"show_hero_banner":true,"show_featured_products":true,"show_collection_grid":true,"show_newsletter":true,"featured_product_count":8,"collection_columns":3},
    "product": {"image_layout":"gallery","show_breadcrumb":true,"show_sku":true,"show_brand":true,"show_related":true,"related_count":4,"image_zoom":true},
    "category": {"default_layout":"grid","items_per_row":3,"show_sidebar_filters":true,"show_sort_bar":true,"show_product_count":true},
    "footer": {"copyright_text":"© 2026 {store_name}. All rights reserved.","show_social_links":true,"instagram":"","facebook":"","twitter":"","youtube":"","whatsapp":""},
    "checkout": {"show_order_summary":true,"allow_coupon":true,"show_trust_badges":true}
  }',
  NOW()
),
(
  'fashion',
  'Fashion',
  'Bold typography and dark header with Rose accents. Ideal for fashion and lifestyle stores.',
  '/themes/fashion/thumbnail.png',
  '/themes/fashion/preview',
  '1.0.0',
  false,
  true,
  '{
    "colors": {"primary":"#be185d","secondary":"#0f172a","accent":"#f43f5e","background":"#ffffff","surface":"#fdf2f8","text":"#0f172a","muted":"#6b7280","border":"#fce7f3"},
    "typography": {"heading_font":"Playfair Display","body_font":"Lato","base_size":"16","heading_weight":"700","body_weight":"400","letter_spacing":"0.02"},
    "header": {"show_announcement_bar":true,"announcement_text":"New arrivals every week","logo_url":null,"logo_width":160,"sticky_header":true,"show_search":true,"show_cart_count":true,"nav_layout":"horizontal"},
    "home": {"show_hero_banner":true,"show_featured_products":true,"show_collection_grid":true,"show_newsletter":true,"featured_product_count":8,"collection_columns":3},
    "product": {"image_layout":"gallery","show_breadcrumb":true,"show_sku":false,"show_brand":true,"show_related":true,"related_count":4,"image_zoom":true},
    "category": {"default_layout":"grid","items_per_row":3,"show_sidebar_filters":true,"show_sort_bar":true,"show_product_count":true},
    "footer": {"copyright_text":"© 2026 {store_name}","show_social_links":true,"instagram":"","facebook":"","twitter":"","youtube":"","whatsapp":""},
    "checkout": {"show_order_summary":true,"allow_coupon":true,"show_trust_badges":true}
  }',
  NOW()
),
(
  'classic',
  'Classic',
  'Traditional ecommerce layout with Blue accents and a structured sidebar. Familiar and trustworthy.',
  '/themes/classic/thumbnail.png',
  '/themes/classic/preview',
  '1.0.0',
  false,
  true,
  '{
    "colors": {"primary":"#1d4ed8","secondary":"#15803d","accent":"#2563eb","background":"#f8fafc","surface":"#ffffff","text":"#1e293b","muted":"#64748b","border":"#cbd5e1"},
    "typography": {"heading_font":"Roboto","body_font":"Open Sans","base_size":"15","heading_weight":"700","body_weight":"400","letter_spacing":"0"},
    "header": {"show_announcement_bar":false,"announcement_text":"","logo_url":null,"logo_width":130,"sticky_header":false,"show_search":true,"show_cart_count":true,"nav_layout":"horizontal"},
    "home": {"show_hero_banner":true,"show_featured_products":true,"show_collection_grid":true,"show_newsletter":false,"featured_product_count":8,"collection_columns":4},
    "product": {"image_layout":"thumbnails-left","show_breadcrumb":true,"show_sku":true,"show_brand":true,"show_related":true,"related_count":4,"image_zoom":false},
    "category": {"default_layout":"grid","items_per_row":4,"show_sidebar_filters":true,"show_sort_bar":true,"show_product_count":true},
    "footer": {"copyright_text":"© 2026 {store_name}. All rights reserved.","show_social_links":false,"instagram":"","facebook":"","twitter":"","youtube":"","whatsapp":""},
    "checkout": {"show_order_summary":true,"allow_coupon":true,"show_trust_badges":true}
  }',
  NOW()
)
ON CONFLICT ("slug") DO UPDATE SET
  "name"          = EXCLUDED."name",
  "description"   = EXCLUDED."description",
  "config_schema" = EXCLUDED."config_schema",
  "updated_at"    = NOW();
