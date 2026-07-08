import { Module } from '@nestjs/common';

import { CollectionsModule } from '../collections/collections.module.js';
import { OrdersModule } from '../orders/orders.module.js';
import { ProductsModule } from '../products/products.module.js';
import { CollectionsResolver } from './resolvers/collections.resolver.js';
import { OrdersResolver } from './resolvers/orders.resolver.js';
import { ProductsResolver } from './resolvers/products.resolver.js';

/**
 * Houses all GraphQL resolvers and imports the domain modules needed to
 * satisfy their service dependencies.
 *
 * To activate GraphQL, add BOTH of the following to AppModule's `imports` array:
 *
 *   GraphQLModule.forRoot<ApolloDriverConfig>({
 *     driver: ApolloDriver,
 *     autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
 *     sortSchema: true,
 *     playground: process.env.NODE_ENV !== 'production',
 *     context: ({ req }: { req: Request }) => ({ req }),
 *   }),
 *   GraphqlModule,
 */
@Module({
  imports: [ProductsModule, OrdersModule, CollectionsModule],
  providers: [ProductsResolver, OrdersResolver, CollectionsResolver],
})
export class GraphqlModule {}
