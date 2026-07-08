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
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import {
  CreateTicketDto,
  ListTicketsQueryDto,
  UpdateTicketDto,
} from './dto/index.js';
import { SupportService } from './support.service.js';

@ApiTags('support')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'support/tickets', version: '1' })
export class SupportController {
  constructor(
    private readonly supportService: SupportService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List support tickets for the current tenant' })
  listTickets(@Query() query: ListTicketsQueryDto) {
    const tenantId = this.ctx.requireTenant();
    return this.supportService.listTickets(tenantId, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a support ticket' })
  createTicket(@Body() body: CreateTicketDto) {
    const tenantId = this.ctx.requireTenant();
    return this.supportService.createTicket(tenantId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single support ticket' })
  findTicket(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.supportService.findTicket(tenantId, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update a support ticket (subject or body only — not status)',
  })
  updateTicket(@Param('id') id: string, @Body() body: UpdateTicketDto) {
    const tenantId = this.ctx.requireTenant();
    return this.supportService.updateTicket(tenantId, id, body);
  }
}
