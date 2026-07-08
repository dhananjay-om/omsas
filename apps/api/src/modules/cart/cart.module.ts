import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { CartController } from './cart.controller.js';
import { CartService } from './cart.service.js';

@Module({
  controllers: [CartController],
  providers: [CartService, TenantGuard],
  exports: [CartService],
})
export class CartModule {}
