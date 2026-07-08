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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { Public } from '../auth/jwt-auth.guard.js';
import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { SaveCustomizationsDto } from './dto/index.js';
import { ThemesService } from './themes.service.js';

// ---------------------------------------------------------------------------
// Public: unauthenticated theme catalogue
// ---------------------------------------------------------------------------

@ApiTags('themes')
@Public()
@Controller({ path: 'themes', version: '1' })
export class ThemesPublicController {
  constructor(private readonly themesService: ThemesService) {}

  @Get()
  @ApiOperation({ summary: 'List all active themes' })
  listThemes() {
    return this.themesService.listThemes();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get theme detail by ID' })
  getTheme(@Param('id') id: string) {
    return this.themesService.getTheme(id);
  }
}

// ---------------------------------------------------------------------------
// Merchant: store-scoped theme management (requires tenant JWT)
// ---------------------------------------------------------------------------

@ApiTags('store-themes')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/themes', version: '1' })
export class StoreThemesController {
  constructor(
    private readonly themesService: ThemesService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List installed themes for a store' })
  list(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.themesService.listStoreThemes(tenantId, storeId);
  }

  @Post(':themeId/install')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Install a theme on a store' })
  install(@Param('storeId') storeId: string, @Param('themeId') themeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.themesService.installTheme(tenantId, storeId, themeId);
  }

  @Post(':themeId/activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate an installed theme' })
  activate(@Param('storeId') storeId: string, @Param('themeId') themeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.themesService.activateTheme(tenantId, storeId, themeId);
  }

  @Get('active')
  @ApiOperation({ summary: 'Get the active theme for a store' })
  getActive(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.themesService.getActiveTheme(tenantId, storeId);
  }

  @Patch('active/customize')
  @ApiOperation({ summary: 'Save draft customizations for the active theme' })
  saveCustomizations(
    @Param('storeId') storeId: string,
    @Body() body: SaveCustomizationsDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.themesService.saveCustomizations(tenantId, storeId, body.customizations);
  }

  @Post('active/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish draft customizations for the active theme' })
  publishCustomizations(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.themesService.publishCustomizations(tenantId, storeId);
  }

  @Delete(':themeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Uninstall a theme from a store (must not be active)' })
  uninstall(@Param('storeId') storeId: string, @Param('themeId') themeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.themesService.uninstallTheme(tenantId, storeId, themeId);
  }
}
