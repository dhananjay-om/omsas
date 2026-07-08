import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { TenantGuard } from '../../tenancy/tenant.guard.js';
import { Public } from '../auth/jwt-auth.guard.js';

import { AcceptInvitationDto, CreateInvitationDto } from './dto/index.js';
import { InvitationsService } from './invitations.service.js';

@ApiTags('invitations')
@ApiBearerAuth()
@Controller({ path: 'invitations', version: '1' })
export class InvitationsController {
  constructor(private readonly invitations: InvitationsService) {}

  @Post()
  @UseGuards(TenantGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Invite a user to join the current tenant' })
  invite(@Body() body: CreateInvitationDto, @Req() req: Request) {
    return this.invitations.invite(req.tenantId!, req.userId!, body);
  }

  @Get()
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'List pending (non-expired, non-accepted) invitations for the current tenant' })
  listPending(@Req() req: Request) {
    return this.invitations.listPending(req.tenantId!);
  }

  @Public()
  @Post('accept')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Accept an invitation by raw token (public endpoint)' })
  accept(@Body() body: AcceptInvitationDto) {
    return this.invitations.accept(body.token);
  }

  @Delete(':id')
  @UseGuards(TenantGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Cancel (delete) a pending invitation' })
  cancel(@Param('id') id: string, @Req() req: Request) {
    return this.invitations.cancel(req.tenantId!, id);
  }
}
