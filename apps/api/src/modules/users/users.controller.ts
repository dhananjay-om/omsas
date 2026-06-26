import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import type { Request } from 'express';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

class UpdateMeDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(120) full_name?: string;
}

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'me', version: '1' })
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async me(@Req() req: Request) {
    const user = await this.prisma.user.findUnique({ where: { id: req.userId! } });
    if (!user) throw new AppException('NOT_FOUND', 'User not found');
    return this.toDto(user);
  }

  @Patch()
  async updateMe(@Req() req: Request, @Body() body: UpdateMeDto) {
    const user = await this.prisma.user.update({
      where: { id: req.userId! },
      data: { full_name: body.full_name },
    });
    return this.toDto(user);
  }

  private toDto(user: {
    id: string; email: string; full_name: string;
    email_verified_at: Date | null; mfa_enabled: boolean; created_at: Date;
  }) {
    return {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      email_verified_at: user.email_verified_at?.toISOString() ?? null,
      mfa_enabled: user.mfa_enabled,
      created_at: user.created_at.toISOString(),
    };
  }
}
