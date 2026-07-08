import { Injectable, Logger } from '@nestjs/common';
import { Prisma, StoreTheme, Theme, ThemeBanner } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { CreateBannerDto, InstallThemeDto, UpdateBannerDto } from './dto/index.js';

// ---------------------------------------------------------------------------
// Default sections config — initialised on first install
// ---------------------------------------------------------------------------

const DEFAULT_SECTIONS: Record<string, unknown[]> = {
  home: [
    { id: 'hero',        type: 'hero_banner',       visible: true,  label: 'Hero Banner',        settings: { autoplay: true, interval: 5 } },
    { id: 'fp',          type: 'featured_products',  visible: true,  label: 'Featured Products',  settings: { title: 'Featured Products', count: 8 } },
    { id: 'collections', type: 'collection_grid',    visible: true,  label: 'Shop by Category',   settings: { title: 'Shop by Category', columns: 3 } },
    { id: 'img-text',    type: 'image_with_text',    visible: false, label: 'Image + Text',        settings: { image_url: '', heading: '', body: '', cta_text: '', cta_url: '', image_side: 'left' } },
    { id: 'newsletter',  type: 'newsletter_signup',  visible: true,  label: 'Newsletter',          settings: { title: 'Subscribe & Save', subtitle: 'Get 10% off your first order', button_text: 'Subscribe' } },
    { id: 'trust',       type: 'trust_badges',       visible: true,  label: 'Trust Badges',        settings: { show_shipping: true, show_returns: true, show_secure: true, show_cod: true } },
  ],
  product: [
    { id: 'detail',  type: 'product_detail',   visible: true, label: 'Product Detail',  settings: {} },
    { id: 'tabs',    type: 'product_tabs',     visible: true, label: 'Description Tabs', settings: { tabs: ['Description', 'Specifications', 'Shipping'] } },
    { id: 'related', type: 'related_products', visible: true, label: 'Related Products', settings: { count: 4, title: 'You May Also Like' } },
  ],
  category: [
    { id: 'listing', type: 'product_listing', visible: true, label: 'Product Grid', settings: {} },
    { id: 'promo',   type: 'category_banner', visible: false, label: 'Category Banner', settings: { image_url: '', text: '' } },
  ],
};

const VALID_PAGES = ['home', 'product', 'category'] as const;

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function mergeSettings(
  existing: Record<string, unknown>,
  patch: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...existing };
  for (const [key, value] of Object.entries(patch)) {
    if (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      existing[key] !== null &&
      typeof existing[key] === 'object' &&
      !Array.isArray(existing[key])
    ) {
      result[key] = { ...(existing[key] as object), ...(value as object) };
    } else {
      result[key] = value;
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Output interfaces
// ---------------------------------------------------------------------------

export interface ThemeLibraryItem {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  thumbnail_url: string | null;
  preview_url: string | null;
  version: string;
  config_schema: Record<string, unknown>;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  installed: boolean;
  store_theme: (StoreTheme & { theme: Theme }) | null;
}

export interface PublishedThemeConfig {
  theme_slug: string;
  theme_name: string;
  settings: unknown;
  sections: unknown;
  custom_css: string | null;
  banners: ThemeBanner[];
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

@Injectable()
export class ThemeService {
  private readonly logger = new Logger(ThemeService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── Library ───────────────────────────────────────────────────────────────

  async getActiveTheme(tenantId: string, storeId: string): Promise<(StoreTheme & { theme: Theme }) | null> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.storeTheme.findFirst({
        where: { store_id: storeId, is_active: true },
        include: { theme: true },
      }) as Promise<(StoreTheme & { theme: Theme }) | null>,
    );
  }

  async getThemeLibrary(tenantId: string, storeId: string): Promise<ThemeLibraryItem[]> {
    const [allThemes, storeThemes] = await Promise.all([
      this.prisma.theme.findMany({
        where: { is_active: true },
        orderBy: { is_default: 'desc' },
      }),
      this.prisma.withTenantContext(tenantId, (tx) =>
        tx.storeTheme.findMany({
          where: { store_id: storeId },
          include: { theme: true },
        }),
      ),
    ]);

    const installedMap = new Map(
      storeThemes.map((st) => [st.theme_id, st as StoreTheme & { theme: Theme }]),
    );

    return allThemes.map((t) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      description: t.description,
      thumbnail_url: t.thumbnail_url,
      preview_url: t.preview_url,
      version: t.version,
      config_schema: t.config_schema as Record<string, unknown>,
      is_default: t.is_default,
      is_active: t.is_active,
      created_at: t.created_at.toISOString(),
      installed: installedMap.has(t.id),
      store_theme: installedMap.get(t.id) ?? null,
    }));
  }

  // ── Install / Activate ────────────────────────────────────────────────────

  async installTheme(
    tenantId: string,
    storeId: string,
    dto: InstallThemeDto,
  ): Promise<StoreTheme & { theme: Theme }> {
    // Themes table has no tenant_id — no RLS needed for this read.
    const theme = await this.prisma.theme.findFirst({
      where: { id: dto.theme_id, is_active: true },
    });
    if (!theme) {
      throw new AppException('NOT_FOUND', 'Theme not found or not active');
    }

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      // Give a better error than the unique constraint violation.
      const existing = await tx.storeTheme.findFirst({
        where: { store_id: storeId, theme_id: dto.theme_id, tenant_id: tenantId },
        select: { id: true },
      });
      if (existing) {
        throw new AppException('CONFLICT', 'This theme is already installed on this store');
      }

      // Auto-activate if no active theme exists for this store yet.
      const hasActive =
        (await tx.storeTheme.count({ where: { store_id: storeId, is_active: true } })) > 0;

      const created = await tx.storeTheme.create({
        data: {
          store_id: storeId,
          tenant_id: tenantId,
          theme_id: dto.theme_id,
          is_active: !hasActive,
          customizations: theme.config_schema as Prisma.InputJsonValue,
          sections_config: DEFAULT_SECTIONS as unknown as Prisma.InputJsonValue,
        },
        include: { theme: true },
      });

      this.logger.log(
        { storeId, themeId: dto.theme_id, autoActivated: !hasActive },
        'ThemeModule: theme installed',
      );

      return created as StoreTheme & { theme: Theme };
    });
  }

  async activateTheme(
    tenantId: string,
    storeId: string,
    storeThemeId: string,
  ): Promise<StoreTheme & { theme: Theme }> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const storeTheme = await tx.storeTheme.findFirst({
        where: { id: storeThemeId, store_id: storeId, tenant_id: tenantId },
        include: { theme: true },
      });
      if (!storeTheme) {
        throw new AppException('NOT_FOUND', 'Theme installation not found on this store');
      }

      // Deactivate all other StoreThemes for this store.
      await tx.storeTheme.updateMany({
        where: { store_id: storeId, tenant_id: tenantId, id: { not: storeThemeId } },
        data: { is_active: false },
      });

      const updated = await tx.storeTheme.update({
        where: { id: storeThemeId },
        data: { is_active: true },
        include: { theme: true },
      });

      this.logger.log({ storeId, storeThemeId }, 'ThemeModule: theme activated');
      return updated as StoreTheme & { theme: Theme };
    });
  }

  // ── Settings ──────────────────────────────────────────────────────────────

  async getSettings(tenantId: string, storeId: string): Promise<Record<string, unknown>> {
    const active = await this.getActiveStoreTheme(tenantId, storeId);
    return active.customizations as Record<string, unknown>;
  }

  async updateSettings(
    tenantId: string,
    storeId: string,
    patch: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const active = await tx.storeTheme.findFirst({
        where: { store_id: storeId, is_active: true },
      });
      if (!active) {
        throw new AppException(
          'NOT_FOUND',
          'No active theme. Please install and activate a theme first.',
        );
      }

      const existing = active.customizations as Record<string, unknown>;
      const merged = mergeSettings(existing, patch);

      const updated = await tx.storeTheme.update({
        where: { id: active.id },
        data: { customizations: merged as Prisma.InputJsonValue },
      });

      return updated.customizations as Record<string, unknown>;
    });
  }

  // ── Sections ──────────────────────────────────────────────────────────────

  async getSections(tenantId: string, storeId: string): Promise<Record<string, unknown[]>> {
    const active = await this.getActiveStoreTheme(tenantId, storeId);
    const sections = active.sections_config as Record<string, unknown[]>;
    if (!sections || Object.keys(sections).length === 0) {
      return DEFAULT_SECTIONS;
    }
    return sections;
  }

  async updateSections(
    tenantId: string,
    storeId: string,
    page: string,
    sections: unknown[],
  ): Promise<Record<string, unknown[]>> {
    if (!(VALID_PAGES as readonly string[]).includes(page)) {
      throw new AppException(
        'VALIDATION_ERROR',
        `Invalid page. Must be one of: ${VALID_PAGES.join(', ')}`,
        { field: 'page' },
      );
    }

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const active = await tx.storeTheme.findFirst({
        where: { store_id: storeId, is_active: true },
      });
      if (!active) {
        throw new AppException(
          'NOT_FOUND',
          'No active theme. Please install and activate a theme first.',
        );
      }

      const existingSections = (active.sections_config as Record<string, unknown[]>) ?? {};
      const merged = { ...existingSections, [page]: sections };

      const updated = await tx.storeTheme.update({
        where: { id: active.id },
        data: { sections_config: merged as unknown as Prisma.InputJsonValue },
      });

      return updated.sections_config as Record<string, unknown[]>;
    });
  }

  // ── Publish / Discard ─────────────────────────────────────────────────────

  async publishTheme(tenantId: string, storeId: string): Promise<StoreTheme> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const active = await tx.storeTheme.findFirst({
        where: { store_id: storeId, is_active: true },
      });
      if (!active) {
        throw new AppException(
          'NOT_FOUND',
          'No active theme. Please install and activate a theme first.',
        );
      }

      const updated = await tx.storeTheme.update({
        where: { id: active.id },
        data: {
          published_customizations: active.customizations as Prisma.InputJsonValue,
          published_css: active.custom_css,
          published_at: new Date(),
        },
      });

      this.logger.log({ storeId }, 'ThemeModule: theme published');
      return updated;
    });
  }

  async discardChanges(tenantId: string, storeId: string): Promise<StoreTheme> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const active = await tx.storeTheme.findFirst({
        where: { store_id: storeId, is_active: true },
      });
      if (!active) {
        throw new AppException(
          'NOT_FOUND',
          'No active theme. Please install and activate a theme first.',
        );
      }

      const updated = await tx.storeTheme.update({
        where: { id: active.id },
        data: {
          customizations: active.published_customizations as Prisma.InputJsonValue,
          custom_css: active.published_css,
        },
      });

      this.logger.log({ storeId }, 'ThemeModule: theme changes discarded');
      return updated;
    });
  }

  // ── Custom CSS ────────────────────────────────────────────────────────────

  async getCustomCss(tenantId: string, storeId: string): Promise<{ css: string | null }> {
    const active = await this.getActiveStoreTheme(tenantId, storeId);
    return { css: active.custom_css };
  }

  async updateCustomCss(
    tenantId: string,
    storeId: string,
    css: string | undefined,
  ): Promise<{ css: string | null }> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const active = await tx.storeTheme.findFirst({
        where: { store_id: storeId, is_active: true },
      });
      if (!active) {
        throw new AppException(
          'NOT_FOUND',
          'No active theme. Please install and activate a theme first.',
        );
      }

      const updated = await tx.storeTheme.update({
        where: { id: active.id },
        data: { custom_css: css ?? null },
      });

      return { css: updated.custom_css };
    });
  }

  // ── Banners ───────────────────────────────────────────────────────────────

  async listBanners(tenantId: string, storeId: string): Promise<ThemeBanner[]> {
    const active = await this.getActiveStoreTheme(tenantId, storeId);
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.themeBanner.findMany({
        where: { store_theme_id: active.id },
        orderBy: { position: 'asc' },
      }),
    );
  }

  async createBanner(
    tenantId: string,
    storeId: string,
    dto: CreateBannerDto,
  ): Promise<ThemeBanner> {
    const active = await this.getActiveStoreTheme(tenantId, storeId);
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.themeBanner.create({
        data: {
          image_url: dto.image_url,
          mobile_image_url: dto.mobile_image_url ?? null,
          title: dto.title ?? null,
          subtitle: dto.subtitle ?? null,
          cta_text: dto.cta_text ?? null,
          cta_url: dto.cta_url ?? null,
          text_position: dto.text_position ?? 'center',
          ...(dto.overlay_opacity !== undefined && { overlay_opacity: dto.overlay_opacity }),
          position: dto.position ?? 0,
          is_active: dto.is_active ?? true,
          store_theme_id: active.id,
          store_id: storeId,
          tenant_id: tenantId,
        },
      }),
    );
  }

  async updateBanner(
    tenantId: string,
    storeId: string,
    bannerId: string,
    dto: UpdateBannerDto,
  ): Promise<ThemeBanner> {
    const active = await this.getActiveStoreTheme(tenantId, storeId);

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const banner = await tx.themeBanner.findFirst({
        where: { id: bannerId, store_theme_id: active.id },
        select: { id: true },
      });
      if (!banner) {
        throw new AppException('NOT_FOUND', 'Banner not found');
      }

      return tx.themeBanner.update({
        where: { id: bannerId },
        data: {
          ...(dto.image_url !== undefined && { image_url: dto.image_url }),
          ...(dto.mobile_image_url !== undefined && { mobile_image_url: dto.mobile_image_url }),
          ...(dto.title !== undefined && { title: dto.title }),
          ...(dto.subtitle !== undefined && { subtitle: dto.subtitle }),
          ...(dto.cta_text !== undefined && { cta_text: dto.cta_text }),
          ...(dto.cta_url !== undefined && { cta_url: dto.cta_url }),
          ...(dto.text_position !== undefined && { text_position: dto.text_position }),
          ...(dto.overlay_opacity !== undefined && { overlay_opacity: dto.overlay_opacity }),
          ...(dto.position !== undefined && { position: dto.position }),
          ...(dto.is_active !== undefined && { is_active: dto.is_active }),
        },
      });
    });
  }

  async reorderBanners(
    tenantId: string,
    storeId: string,
    ids: string[],
  ): Promise<ThemeBanner[]> {
    const active = await this.getActiveStoreTheme(tenantId, storeId);

    await this.prisma.withTenantContext(tenantId, async (tx) => {
      await Promise.all(
        ids.map((id, idx) =>
          tx.themeBanner.updateMany({
            where: { id, store_theme_id: active.id },
            data: { position: idx },
          }),
        ),
      );
    });

    return this.listBanners(tenantId, storeId);
  }

  async deleteBanner(tenantId: string, storeId: string, bannerId: string): Promise<void> {
    const active = await this.getActiveStoreTheme(tenantId, storeId);

    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const banner = await tx.themeBanner.findFirst({
        where: { id: bannerId, store_theme_id: active.id },
        select: { id: true },
      });
      if (!banner) {
        throw new AppException('NOT_FOUND', 'Banner not found');
      }
      await tx.themeBanner.delete({ where: { id: bannerId } });
    });
  }

  // ── Public storefront endpoint ────────────────────────────────────────────

  async getPublishedThemeConfig(
    storeId: string,
    tenantId: string,
  ): Promise<PublishedThemeConfig | null> {
    const st = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.storeTheme.findFirst({
        where: { store_id: storeId, is_active: true },
        include: {
          theme: true,
          banners: { where: { is_active: true }, orderBy: { position: 'asc' } },
        },
      }),
    );

    if (!st) return null;

    const storeTheme = st as StoreTheme & { theme: Theme; banners: ThemeBanner[] };

    return {
      theme_slug: storeTheme.theme.slug,
      theme_name: storeTheme.theme.name,
      settings: storeTheme.published_customizations,
      sections: storeTheme.sections_config,
      custom_css: storeTheme.published_css ?? null,
      banners: storeTheme.banners,
    };
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private async getActiveStoreTheme(tenantId: string, storeId: string): Promise<StoreTheme> {
    const st = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.storeTheme.findFirst({
        where: { store_id: storeId, is_active: true },
      }),
    );
    if (!st) {
      throw new AppException(
        'NOT_FOUND',
        'No active theme. Please install and activate a theme first.',
      );
    }
    return st;
  }
}
