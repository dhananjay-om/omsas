import { Args, ID, Int, Query, Resolver } from '@nestjs/graphql';

import { AppException } from '../../../common/app-exception.js';
import { TenantContext } from '../../../tenancy/tenant-context.js';
import { OrderListItemDto, OrdersService } from '../../orders/orders.service.js';
import { OrderType } from '../types/order.type.js';

@Resolver(() => OrderType)
export class OrdersResolver {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly ctx: TenantContext,
  ) {}

  @Query(() => [OrderType], { description: 'List orders for a store.' })
  async orders(
    @Args('storeId', { type: () => ID }) storeId: string,
    @Args('page', { type: () => Int, nullable: true, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, nullable: true, defaultValue: 25 }) limit: number,
  ): Promise<OrderType[]> {
    const tenantId = this.ctx.requireTenant();
    const result = await this.ordersService.list(tenantId, storeId, { page, limit });
    return result.data.map((o) => this.fromListItem(o));
  }

  @Query(() => OrderType, { nullable: true, description: 'Fetch a single order by ID.' })
  async order(
    @Args('storeId', { type: () => ID }) storeId: string,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<OrderType | null> {
    const tenantId = this.ctx.requireTenant();
    try {
      const o = await this.ordersService.findOne(tenantId, storeId, id);
      return {
        id: o.id,
        order_number: o.order_number,
        status: o.status,
        total_amount: o.total,
        created_at: o.created_at,
      };
    } catch (err) {
      if (err instanceof AppException && err.code === 'NOT_FOUND') {
        return null;
      }
      throw err;
    }
  }

  // ── Private mappers ──────────────────────────────────────────────────────

  private fromListItem(o: OrderListItemDto): OrderType {
    return {
      id: o.id,
      order_number: o.order_number,
      status: o.status,
      total_amount: o.total,
      created_at: o.created_at,
    };
  }
}
