import { Injectable, Logger } from '@nestjs/common';
import { Prisma, StoreTheme, Theme } from '@prisma/client';
import { PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { CreateThemeDto, StoreThemeDto, ThemeDto, UpdateThemeDto } from './dto/index.js';

// ---------------------------------------------------------------------------
// Internal Prisma payload type — StoreTheme row with theme relation loaded
// ---------------------------------------------------------------------------

type StoreThemeWithThemeRow = StoreTheme & { theme: Theme };

// ---------------------------------------------------------------------------
// Reusable include constant (satisfies gives compile-time safety)
// ---------------------------------------------------------------------------

const STORE_THEME_INCLUDE = {
  theme: true,
} satisfies Prisma.StoreThemeInclude;

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

@Injectable()
export class ThemesService {
  private readonly logger = new Logger(ThemesService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── Public (no tenant context — themes table has no tenant_id) ──────────

  async listThemes(): Promise<ThemeDto[]> {
    const themes = await this.prisma.theme.findMany({
      where: { is_active: true },
      orderBy: [{ is_default: 'desc' }, { name: 'asc' }],
    });
    return themes.map((t) => this.toThemeDto(t));
  }

  async getTheme(id: string): Promise<ThemeDto> {
    const theme = await this.prisma.theme.findFirst({
      where: { id, is_active: true },
    });
    if (!theme) {
      throw new AppException('NOT_FOUND', 'Theme not found');
    }
    return this.toThemeDto(theme);
  }

  // ── Merchant (store_themes table has tenant_id — use withTenantContext) ──

  async listStoreThemes(tenantId: string, storeId: string): Promise<StoreThemeDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      const storeThemes = await tx.storeTheme.findMany({
        where: { store_id: storeId, tenant_id: tenantId },
        include: STORE_THEME_INCLUDE,
        orderBy: { installed_at: 'asc' },
      });

      return (storeThemes as StoreThemeWithThemeRow[]).map((st) => this.toStoreThemeDto(st));
    });
  }

  async installTheme(
    tenantId: string,
    storeId: string,
    themeId: string,
  ): Promise<StoreThemeDto> {
    // Validate the theme exists and is active. themes has no tenant_id so
    // no withTenantContext needed here.
    const theme = await this.prisma.theme.findFirst({
      where: { id: themeId, is_active: true },
    });
    if (!theme) {
      throw new AppException('NOT_FOUND', 'Theme not found or not active');
    }

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStore(tx, tenantId, storeId);

      // If already installed, return the existing record.
      const existing = await tx.storeTheme.findFirst({
        where: { store_id: storeId, theme_id: themeId, tenant_id: tenantId },
        include: STORE_THEME_INCLUDE,
      });
      if (existing) {
        return this.toStoreThemeDto(existing as StoreThemeWithThemeRow);
      }

      // Auto-activate if this is the first theme installed for the store.
      const existingCount = await tx.storeTheme.count({
        where: { store_id: storeId, tenant_id: tenantId },
      });
      const isFirst = existingCount === 0;

      const storeTheme = await tx.storeTheme.create({
        data: {
          store_id: storeId,
          tenant_id: tenantId,
          theme_id: themeId,
          is_active: isFirst,
        },
        include: STORE_THEME_INCLUDE,
      });

      this.logger.log(
        { storeId, themeId, autoActivated: isFirst },
        'Theme installed',
      );
      return this.toStoreThemeDto(storeTheme as StoreThemeWithThemeRow);
    });
  }

  async activateTheme(
    tenantId: string,
    storeId: string,
    themeId: string,
  ): Promise<StoreThemeDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      // The theme must already be installed (store_theme row must exist).
      const storeTheme = await tx.storeTheme.findFirst({
        where: { store_id: storeId, theme_id: themeId, tenant_id: tenantId },
        include: STORE_THEME_INCLUDE,
      });
      if (!storeTheme) {
        throw new AppException('NOT_FOUND', 'Theme is not installed on this store');
      }

      // Deactivate all other themes for this store.
      await tx.storeTheme.updateMany({
        where: {
          store_id: storeId,
          tenant_id: tenantId,
          id: { not: storeTheme.id },
        },
        data: { is_active: false },
      });

      // If customizations are empty, seed them from the theme's config_schema
      // by extracting only the `.default` value from each field definition.
      const currentCustomizations = storeTheme.customizations as Record<string, unknown>;
      const isCustomizationsEmpty = Object.keys(currentCustomizations).length === 0;

      const themeRow = (storeTheme as StoreThemeWithThemeRow).theme;
      const updated = await tx.storeTheme.update({
        where: { id: storeTheme.id },
        data: {
          is_active: true,
          ...(isCustomizationsEmpty && {
            customizations: this.extractDefaultCustomizations(
              themeRow.config_schema as Record<string, unknown>,
            ) as Prisma.InputJsonValue,
          }),
        },
        include: STORE_THEME_INCLUDE,
      });

      this.logger.log({ storeId, themeId }, 'Theme activated');
      return this.toStoreThemeDto(updated as StoreThemeWithThemeRow);
    });
  }

  async getActiveTheme(tenantId: string, storeId: string): Promise<StoreThemeDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const storeTheme = await tx.storeTheme.findFirst({
        where: { store_id: storeId, tenant_id: tenantId, is_active: true },
        include: STORE_THEME_INCLUDE,
      });
      if (!storeTheme) {
        throw new AppException('NOT_FOUND', 'No active theme for this store');
      }
      return this.toStoreThemeDto(storeTheme as StoreThemeWithThemeRow);
    });
  }

  async saveCustomizations(
    tenantId: string,
    storeId: string,
    customizations: Record<string, unknown>,
  ): Promise<StoreThemeDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const active = await tx.storeTheme.findFirst({
        where: { store_id: storeId, tenant_id: tenantId, is_active: true },
        select: { id: true },
      });
      if (!active) {
        throw new AppException('NOT_FOUND', 'No active theme for this store');
      }

      const updated = await tx.storeTheme.update({
        where: { id: active.id },
        data: { customizations: customizations as Prisma.InputJsonValue },
        include: STORE_THEME_INCLUDE,
      });

      return this.toStoreThemeDto(updated as StoreThemeWithThemeRow);
    });
  }

  async publishCustomizations(tenantId: string, storeId: string): Promise<StoreThemeDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const active = await tx.storeTheme.findFirst({
        where: { store_id: storeId, tenant_id: tenantId, is_active: true },
        select: { id: true, customizations: true },
      });
      if (!active) {
        throw new AppException('NOT_FOUND', 'No active theme for this store');
      }

      const updated = await tx.storeTheme.update({
        where: { id: active.id },
        data: {
          published_customizations: active.customizations as Prisma.InputJsonValue,
          published_at: new Date(),
        },
        include: STORE_THEME_INCLUDE,
      });

      this.logger.log({ storeId }, 'Theme customizations published');
      return this.toStoreThemeDto(updated as StoreThemeWithThemeRow);
    });
  }

  async uninstallTheme(
    tenantId: string,
    storeId: string,
    themeId: string,
  ): Promise<void> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const storeTheme = await tx.storeTheme.findFirst({
        where: { store_id: storeId, theme_id: themeId, tenant_id: tenantId },
        select: { id: true, is_active: true },
      });
      if (!storeTheme) {
        throw new AppException('NOT_FOUND', 'Theme is not installed on this store');
      }
      if (storeTheme.is_active) {
        throw new AppException(
          'VALIDATION_ERROR',
          'Cannot uninstall the active theme — activate another theme first',
        );
      }

      await tx.storeTheme.delete({ where: { id: storeTheme.id } });
      this.logger.log({ storeId, themeId }, 'Theme uninstalled');
    });
  }

  // ── Super-admin ──────────────────────────────────────────────────────────

  async createTheme(dto: CreateThemeDto): Promise<ThemeDto> {
    try {
      const theme = await this.prisma.theme.create({
        data: {
          slug: dto.slug,
          name: dto.name,
          description: dto.description ?? null,
          thumbnail_url: dto.thumbnail_url ?? null,
          preview_url: dto.preview_url ?? null,
          version: dto.version ?? '1.0.0',
          config_schema: (dto.config_schema ?? {}) as Prisma.InputJsonValue,
          is_default: dto.is_default ?? false,
        },
      });
      this.logger.log({ themeId: theme.id, slug: theme.slug }, 'Theme created');
      return this.toThemeDto(theme);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new AppException('CONFLICT', 'A theme with this slug already exists');
      }
      throw error;
    }
  }

  async updateTheme(id: string, dto: UpdateThemeDto): Promise<ThemeDto> {
    const existing = await this.prisma.theme.findUnique({ where: { id } });
    if (!existing) {
      throw new AppException('NOT_FOUND', 'Theme not found');
    }

    try {
      const theme = await this.prisma.theme.update({
        where: { id },
        data: {
          ...(dto.slug !== undefined && { slug: dto.slug }),
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.description !== undefined && { description: dto.description }),
          ...(dto.thumbnail_url !== undefined && { thumbnail_url: dto.thumbnail_url }),
          ...(dto.preview_url !== undefined && { preview_url: dto.preview_url }),
          ...(dto.version !== undefined && { version: dto.version }),
          ...(dto.config_schema !== undefined && {
            config_schema: dto.config_schema as Prisma.InputJsonValue,
          }),
          ...(dto.is_default !== undefined && { is_default: dto.is_default }),
        },
      });
      this.logger.log({ themeId: id }, 'Theme updated');
      return this.toThemeDto(theme);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new AppException('CONFLICT', 'A theme with this slug already exists');
      }
      throw error;
    }
  }

  // ── Private helpers ──────────────────────────────────────────────────────

  private async assertStore(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
  ): Promise<void> {
    const store = await tx.store.findFirst({
      where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      select: { id: true },
    });
    if (!store) {
      throw new AppException('NOT_FOUND', 'Store not found');
    }
  }

  private extractDefaultCustomizations(
    configSchema: Record<string, unknown>,
  ): Record<string, Record<string, unknown>> {
    const result: Record<string, Record<string, unknown>> = {};
    for (const [sectionKey, sectionValue] of Object.entries(configSchema)) {
      const fields = sectionValue as Record<string, { default: unknown }>;
      result[sectionKey] = {};
      for (const [fieldKey, fieldDef] of Object.entries(fields)) {
        result[sectionKey][fieldKey] = fieldDef.default;
      }
    }
    return result;
  }

  private toThemeDto(theme: Theme): ThemeDto {
    return {
      id: theme.id,
      slug: theme.slug,
      name: theme.name,
      description: theme.description,
      thumbnail_url: theme.thumbnail_url,
      preview_url: theme.preview_url,
      version: theme.version,
      config_schema: theme.config_schema as Record<string, unknown>,
      is_default: theme.is_default,
      created_at: theme.created_at.toISOString(),
    };
  }

  private toStoreThemeDto(st: StoreThemeWithThemeRow): StoreThemeDto {
    return {
      id: st.id,
      store_id: st.store_id,
      theme_id: st.theme_id,
      is_active: st.is_active,
      customizations: st.customizations as Record<string, unknown>,
      published_customizations: st.published_customizations as Record<string, unknown>,
      installed_at: st.installed_at.toISOString(),
      published_at: st.published_at?.toISOString() ?? null,
      theme: this.toThemeDto(st.theme),
    };
  }
}
