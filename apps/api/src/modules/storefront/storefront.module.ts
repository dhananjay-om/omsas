import { Module } from '@nestjs/common';

import { DiscountsModule } from '../discounts/discounts.module.js';
import { TaxModule } from '../tax/tax.module.js';
import { ThemeModule } from '../theme/theme.module.js';

import { StorefrontController } from './storefront.controller.js';
import { StorefrontService } from './storefront.service.js';

/**
 * Public headless storefront module.
 *
 * Exposes read-only, unauthenticated REST endpoints that custom storefronts
 * (Next.js, React Native, etc.) use to fetch products, collections, pages, and
 * blog posts for a given store handle.
 *
 * - No `TenantGuard` — tenant is resolved from the store handle, not a JWT.
 * - All controller methods are decorated with `@Public()` at the class level.
 * - `PrismaService` is injected from the global `InfrastructureModule`.
 * - `DiscountsModule` is imported to support discount validation at checkout.
 * - `ThemeModule` is imported to expose the full published theme config endpoint.
 */
@Module({
  imports: [DiscountsModule, TaxModule, ThemeModule],
  controllers: [StorefrontController],
  providers: [StorefrontService],
})
export class StorefrontModule {}
