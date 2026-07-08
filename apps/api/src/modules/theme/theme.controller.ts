import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import {
  CreateBannerDto,
  InstallThemeDto,
  ReorderBannersDto,
  UpdateBannerDto,
  UpdateCustomCssDto,
  UpdateSectionsDto,
} from './dto/index.js';
import { ThemeService } from './theme.service.js';

@ApiTags('theme')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/theme', version: '1' })
export class ThemeController {
  constructor(
    private readonly themeService: ThemeService,
    private readonly ctx: TenantContext,
  ) {}

  // ── Theme selection ───────────────────────────────────────────────────────

  @Get()
  @ApiOperation({ summary: 'Get the active theme for a store' })
  getActive(@Param('storeId') storeId: string) {
    return this.themeService.getActiveTheme(this.ctx.requireTenant(), storeId);
  }

  @Get('library')
  @ApiOperation({ summary: 'List all themes with installation status for this store' })
  getLibrary(@Param('storeId') storeId: string) {
    return this.themeService.getThemeLibrary(this.ctx.requireTenant(), storeId);
  }

  @Post('install')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Install a theme on this store' })
  installTheme(@Param('storeId') storeId: string, @Body() dto: InstallThemeDto) {
    return this.themeService.installTheme(this.ctx.requireTenant(), storeId, dto);
  }

  @Post(':storeThemeId/activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate an installed theme by its StoreTheme ID' })
  activateTheme(
    @Param('storeId') storeId: string,
    @Param('storeThemeId') storeThemeId: string,
  ) {
    return this.themeService.activateTheme(this.ctx.requireTenant(), storeId, storeThemeId);
  }

  // ── Settings ──────────────────────────────────────────────────────────────

  @Get('settings')
  @ApiOperation({ summary: 'Get draft customization settings for the active theme' })
  getSettings(@Param('storeId') storeId: string) {
    return this.themeService.getSettings(this.ctx.requireTenant(), storeId);
  }

  @Put('settings')
  @ApiOperation({ summary: 'Merge-update draft customization settings for the active theme' })
  updateSettings(
    @Param('storeId') storeId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.themeService.updateSettings(this.ctx.requireTenant(), storeId, body);
  }

  // ── Sections ──────────────────────────────────────────────────────────────

  @Get('sections')
  @ApiOperation({ summary: 'Get sections config for the active theme' })
  getSections(@Param('storeId') storeId: string) {
    return this.themeService.getSections(this.ctx.requireTenant(), storeId);
  }

  @Put('sections/:page')
  @ApiOperation({ summary: 'Update sections for a specific page (home | product | category)' })
  updateSections(
    @Param('storeId') storeId: string,
    @Param('page') page: string,
    @Body() dto: UpdateSectionsDto,
  ) {
    return this.themeService.updateSections(
      this.ctx.requireTenant(),
      storeId,
      page,
      dto.sections,
    );
  }

  // ── Publish / Discard ─────────────────────────────────────────────────────

  @Post('publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish draft customizations to the live storefront' })
  publishTheme(@Param('storeId') storeId: string) {
    return this.themeService.publishTheme(this.ctx.requireTenant(), storeId);
  }

  @Post('discard')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Discard draft changes, reverting to last published state' })
  discardChanges(@Param('storeId') storeId: string) {
    return this.themeService.discardChanges(this.ctx.requireTenant(), storeId);
  }

  // ── Custom CSS ────────────────────────────────────────────────────────────

  @Get('css')
  @ApiOperation({ summary: 'Get draft custom CSS for the active theme' })
  getCustomCss(@Param('storeId') storeId: string) {
    return this.themeService.getCustomCss(this.ctx.requireTenant(), storeId);
  }

  @Put('css')
  @ApiOperation({ summary: 'Update draft custom CSS for the active theme' })
  updateCustomCss(
    @Param('storeId') storeId: string,
    @Body() dto: UpdateCustomCssDto,
  ) {
    return this.themeService.updateCustomCss(this.ctx.requireTenant(), storeId, dto.css);
  }

  // ── Banners ───────────────────────────────────────────────────────────────
  // NOTE: PATCH /banners/reorder MUST be declared before PUT/DELETE /banners/:id
  // to prevent NestJS from treating "reorder" as a banner ID.

  @Get('banners')
  @ApiOperation({ summary: 'List hero banners for the active theme' })
  listBanners(@Param('storeId') storeId: string) {
    return this.themeService.listBanners(this.ctx.requireTenant(), storeId);
  }

  @Post('banners')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a hero banner for the active theme' })
  createBanner(@Param('storeId') storeId: string, @Body() dto: CreateBannerDto) {
    return this.themeService.createBanner(this.ctx.requireTenant(), storeId, dto);
  }

  @Patch('banners/reorder')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reorder banners by providing an ordered list of IDs' })
  reorderBanners(@Param('storeId') storeId: string, @Body() dto: ReorderBannersDto) {
    return this.themeService.reorderBanners(this.ctx.requireTenant(), storeId, dto.ids);
  }

  @Put('banners/:id')
  @ApiOperation({ summary: 'Update a hero banner' })
  updateBanner(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() dto: UpdateBannerDto,
  ) {
    return this.themeService.updateBanner(this.ctx.requireTenant(), storeId, id, dto);
  }

  @Delete('banners/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a hero banner' })
  deleteBanner(@Param('storeId') storeId: string, @Param('id') id: string) {
    return this.themeService.deleteBanner(this.ctx.requireTenant(), storeId, id);
  }
}
