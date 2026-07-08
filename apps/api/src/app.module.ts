import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { GraphQLModule } from '@nestjs/graphql';
import { join } from 'path';
import { LoggerModule } from 'nestjs-pino';

import { HealthController } from './common/health.controller.js';
import { envSchema, loadEnv } from './config/env.js';
import { InfrastructureModule } from './infrastructure/infrastructure.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { JwtAuthGuard } from './modules/auth/jwt-auth.guard.js';
import { BrandsModule } from './modules/brands/brands.module.js';
import { CampaignsModule } from './modules/campaigns/campaigns.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { CustomersModule } from './modules/customers/customers.module.js';
import { CollectionsModule } from './modules/collections/collections.module.js';
import { DomainsModule } from './modules/domains/domains.module.js';
import { FulfillmentsModule } from './modules/fulfillments/fulfillments.module.js';
import { OrderInvoicesModule } from './modules/order-invoices/order-invoices.module.js';
import { GraphqlModule } from './modules/graphql/graphql.module.js';
import { OnboardingModule } from './modules/onboarding/onboarding.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { ReturnsModule } from './modules/returns/returns.module.js';
import { BillingModule } from './modules/billing/billing.module.js';
import { CmsModule } from './modules/cms/cms.module.js';
import { InventoryModule } from './modules/inventory/inventory.module.js';
import { LocationsModule } from './modules/locations/locations.module.js';
import { CartModule } from './modules/cart/cart.module.js';
import { CustomerAuthModule } from './modules/customer-auth/customer-auth.module.js';
import { DiscountCodesModule } from './modules/discount-codes/discount-codes.module.js';
import { DiscountsModule } from './modules/discounts/discounts.module.js';
import { InvitationsModule } from './modules/invitations/invitations.module.js';
import { MenusModule } from './modules/menus/menus.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { ShippingModule } from './modules/shipping/shipping.module.js';
import { StorefrontModule } from './modules/storefront/storefront.module.js';
import { StoresModule } from './modules/stores/stores.module.js';
import { UploadModule } from './modules/upload/upload.module.js';
import { SupportModule } from './modules/support/support.module.js';
import { ThemeModule } from './modules/theme/theme.module.js';
import { ThemeSettingsModule } from './modules/theme-settings/theme-settings.module.js';
import { ThemesModule } from './modules/themes/themes.module.js';
import { TenantsModule } from './modules/tenants/tenants.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { WebhooksModule } from './modules/webhooks/webhooks.module.js';
import { TaxModule } from './modules/tax/tax.module.js';
import { TenancyModule } from './tenancy/tenancy.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
      load: [loadEnv],
      validate: (raw) => envSchema.parse(raw),
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
        transport:
          process.env.NODE_ENV === 'development'
            ? { target: 'pino-pretty', options: { singleLine: true } }
            : undefined,
        redact: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.password_hash'],
      },
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: Number(process.env.RATE_LIMIT_GLOBAL_PER_MIN ?? 600),
      },
    ]),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      playground: process.env.NODE_ENV !== 'production',
      context: ({ req }: { req: Request }) => ({ req }),
    }),
    InfrastructureModule,
    TenancyModule,
    AuthModule,
    UsersModule,
    TenantsModule,
    StoresModule,
    UploadModule,
    DomainsModule,
    CategoriesModule,
    BrandsModule,
    CollectionsModule,
    ProductsModule,
    CustomersModule,
    FulfillmentsModule,
    OrderInvoicesModule,
    OrdersModule,
    ReturnsModule,
    BillingModule,
    CmsModule,
    LocationsModule,
    InventoryModule,
    MenusModule,
    ThemeModule,
    ThemeSettingsModule,
    DiscountCodesModule,
    DiscountsModule,
    CartModule,
    CustomerAuthModule,
    InvitationsModule,
    PaymentsModule,
    AdminModule,
    DashboardModule,
    ReportsModule,
    WebhooksModule,
    ShippingModule,
    CampaignsModule,
    GraphqlModule,
    StorefrontModule,
    TaxModule,
    OnboardingModule,
    SupportModule,
    ThemesModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AppModule {}
