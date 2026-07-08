import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { SuperAdminGuard } from '../admin/super-admin.guard.js';

import {
  AdminListTicketsQueryDto,
  AdminUpdateTicketDto,
  ImpersonateDto,
} from './dto/index.js';
import { SupportService } from './support.service.js';

/**
 * All super-admin support + impersonation routes sit under the `/admin` prefix:
 *   GET    /api/v1/admin/support/tickets
 *   PATCH  /api/v1/admin/support/tickets/:id
 *   POST   /api/v1/admin/impersonate
 */
@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@Controller({ path: 'admin', version: '1' })
export class AdminSupportController {
  constructor(
    private readonly supportService: SupportService,
    private readonly ctx: TenantContext,
  ) {}

  @Get('support/tickets')
  @ApiOperation({ summary: 'List all support tickets across all tenants (super-admin)' })
  listAllTickets(@Query() query: AdminListTicketsQueryDto) {
    return this.supportService.adminListTickets(query);
  }

  @Patch('support/tickets/:id')
  @ApiOperation({ summary: 'Update ticket status (super-admin)' })
  updateTicketStatus(@Param('id') id: string, @Body() body: AdminUpdateTicketDto) {
    return this.supportService.adminUpdateTicket(id, body);
  }

  @Post('impersonate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Generate a 15-minute impersonation JWT for a user within a tenant (super-admin)',
  })
  impersonate(@Body() body: ImpersonateDto) {
    // requireUser() is safe here: JwtAuthGuard (global) always runs before
    // SuperAdminGuard and populates userId from the Bearer sub claim.
    const actorId = this.ctx.requireUser();
    return this.supportService.impersonate(body, actorId);
  }
}
