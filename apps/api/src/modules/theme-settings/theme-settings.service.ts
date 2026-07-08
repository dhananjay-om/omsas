import { Injectable, Logger } from '@nestjs/common';
import { Prisma, ThemeSettings } from '@prisma/client';

import { PrismaService } from '../../infrastructure/prisma.service.js';

import { UpdateThemeSettingsDto } from './dto/index.js';

// ---------------------------------------------------------------------------
// Response DTO shape
// ---------------------------------------------------------------------------

export interface ThemeSettingsDto {
  id: string;
  tenant_id: string;
  store_id: string;
  theme_id: string;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

@Injectable()
export class ThemeSettingsService {
  private readonly logger = new Logger(ThemeSettingsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Return the theme settings for a store.
   * If no record exists yet, create one with default values so callers
   * always get a usable object back.
   */
  async get(tenantId: string, storeId: string): Promise<ThemeSettingsDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      let record = await tx.themeSettings.findUnique({
        where: { store_id: storeId },
      });

      if (!record) {
        record = await tx.themeSettings.create({
          data: {
            tenant_id: tenantId,
            store_id: storeId,
            theme_id: 'minimal',
            settings: {},
          },
        });
        this.logger.log({ storeId }, 'ThemeSettings initialized with defaults');
      }

      return this.toDto(record);
    });
  }

  /**
   * Upsert theme settings for a store. Partial updates — supply only the
   * fields you want to change. Missing fields are preserved on update, or
   * set to their defaults on first create.
   */
  async update(
    tenantId: string,
    storeId: string,
    dto: UpdateThemeSettingsDto,
  ): Promise<ThemeSettingsDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const result = await tx.themeSettings.upsert({
        where: { store_id: storeId },
        update: {
          ...(dto.theme_id !== undefined && { theme_id: dto.theme_id }),
          ...(dto.settings !== undefined && {
            settings: dto.settings as Prisma.InputJsonValue,
          }),
        },
        create: {
          tenant_id: tenantId,
          store_id: storeId,
          theme_id: dto.theme_id ?? 'minimal',
          settings: (dto.settings ?? {}) as Prisma.InputJsonValue,
        },
      });

      this.logger.log({ storeId, patch: Object.keys(dto) }, 'ThemeSettings updated');
      return this.toDto(result);
    });
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private toDto(raw: ThemeSettings): ThemeSettingsDto {
    return {
      id: raw.id,
      tenant_id: raw.tenant_id,
      store_id: raw.store_id,
      theme_id: raw.theme_id,
      settings: raw.settings as Record<string, unknown>,
      created_at: raw.created_at.toISOString(),
      updated_at: raw.updated_at.toISOString(),
    };
  }
}
