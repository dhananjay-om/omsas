import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AdminService } from './admin.service.js';
import { ListTenantsQueryDto, SuspendTenantDto } from './dto/index.js';
import { SuperAdminGuard } from './super-admin.guard.js';

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@Controller({ path: 'admin/tenants', version: '1' })
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get()
  @ApiOperation({ summary: 'List all tenants (super-admin)' })
  listTenants(@Query() query: ListTenantsQueryDto) {
    return this.admin.listTenants(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get tenant detail with memberships (super-admin)' })
  getTenant(@Param('id') id: string) {
    return this.admin.getTenant(id);
  }

  @Post(':id/suspend')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Suspend a tenant and all its stores (super-admin)' })
  suspendTenant(@Param('id') id: string, @Body() body: SuspendTenantDto) {
    return this.admin.suspendTenant(id, body.reason);
  }

  @Post(':id/activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate a suspended tenant (super-admin)' })
  activateTenant(@Param('id') id: string) {
    return this.admin.activateTenant(id);
  }
}
