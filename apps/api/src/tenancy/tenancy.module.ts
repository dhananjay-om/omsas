import { Global, MiddlewareConsumer, Module, NestModule } from '@nestjs/common';

import { TenantContext } from './tenant-context.js';
import { TenantResolverMiddleware } from './tenant-resolver.middleware.js';

@Global()
@Module({
  providers: [TenantContext],
  exports: [TenantContext],
})
export class TenancyModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantResolverMiddleware).forRoutes('*');
  }
}
