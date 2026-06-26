import { Body, Controller, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { PrismaService } from '../../infrastructure/prisma.service.js';

import {
  ForgotPasswordDto,
  LoginDto,
  MfaVerifyDto,
  RefreshDto,
  ResetPasswordDto,
  SignupDto,
  VerifyEmailDto,
} from './dto/index.js';
import { Public, JwtAuthGuard } from './jwt-auth.guard.js';
import { AuthService } from './auth.service.js';

@ApiTags('auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  @Public()
  @Post('signup')
  @ApiOperation({ summary: 'Register a new merchant account' })
  signup(@Body() body: SignupDto) {
    return this.auth.signup(body);
  }

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Login with email + password (+ MFA code if enabled)' })
  login(@Body() body: LoginDto, @Req() req: Request) {
    return this.auth.login({
      ...body,
      userAgent: req.headers['user-agent'],
      ip: req.ip,
    });
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  verifyEmail(@Body() body: VerifyEmailDto) {
    return this.auth.verifyEmail(body.token).then(() => ({ verified: true }));
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() body: ForgotPasswordDto) {
    return this.auth.forgotPassword(body.email).then(() => ({ sent: true }));
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() body: ResetPasswordDto) {
    return this.auth.resetPassword(body.token, body.password).then(() => ({ reset: true }));
  }

  @Public()
  @Post('refresh')
  refresh(@Body() body: RefreshDto, @Req() req: Request) {
    return this.auth.refresh(body.refresh_token, {
      userAgent: req.headers['user-agent'],
      ip: req.ip,
    });
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('mfa/enroll')
  @HttpCode(HttpStatus.OK)
  async mfaEnroll(@Req() req: Request) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: req.userId! } });
    return this.auth.mfaEnroll(req.userId!, user.email);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('mfa/verify')
  @HttpCode(HttpStatus.OK)
  async mfaVerify(@Body() body: MfaVerifyDto, @Req() req: Request) {
    await this.auth.mfaVerify(req.userId!, body.code);
    return { enabled: true };
  }
}
