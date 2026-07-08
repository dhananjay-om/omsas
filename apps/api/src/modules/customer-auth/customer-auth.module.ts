import { Module } from '@nestjs/common';

import { PasswordService } from '../auth/password.service.js';

import { CustomerAuthController } from './customer-auth.controller.js';
import { CustomerJwtGuard } from './customer-auth.guard.js';
import { CustomerAuthService } from './customer-auth.service.js';

/**
 * CustomerAuthModule wires up storefront-facing customer authentication.
 *
 * PrismaService and JwtService are available from the global InfrastructureModule
 * so they do not need to be imported here. PasswordService has no special
 * dependencies (only argon2) so it is declared as a local provider.
 */
@Module({
  controllers: [CustomerAuthController],
  providers: [CustomerAuthService, PasswordService, CustomerJwtGuard],
  exports: [CustomerJwtGuard],
})
export class CustomerAuthModule {}
