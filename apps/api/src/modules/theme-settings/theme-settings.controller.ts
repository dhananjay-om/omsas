import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { UpdateThemeSettingsDto } from './dto/index.js';
import { ThemeSettingsService } from './theme-settings.service.js';

@ApiTags('cms')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/theme-settings', version: '1' })
export class ThemeSettingsController {
  constructor(
    private readonly themeSettingsService: ThemeSettingsService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Get theme settings for a store (creates defaults on first access)',
  })
  get(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.themeSettingsService.get(tenantId, storeId);
  }

  @Patch()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update theme settings for a store' })
  update(@Param('storeId') storeId: string, @Body() body: UpdateThemeSettingsDto) {
    const tenantId = this.ctx.requireTenant();
    return this.themeSettingsService.update(tenantId, storeId, body);
  }
}
