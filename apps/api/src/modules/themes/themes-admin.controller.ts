import { Body, Controller, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { SuperAdminGuard } from '../admin/super-admin.guard.js';

import { CreateThemeDto, UpdateThemeDto } from './dto/index.js';
import { ThemesService } from './themes.service.js';

@ApiTags('admin-themes')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@Controller({ path: 'admin/themes', version: '1' })
export class ThemesAdminController {
  constructor(private readonly themesService: ThemesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new theme in the registry' })
  create(@Body() body: CreateThemeDto) {
    return this.themesService.createTheme(body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an existing theme in the registry' })
  update(@Param('id') id: string, @Body() body: UpdateThemeDto) {
    return this.themesService.updateTheme(id, body);
  }
}
