import { Args, ID, Int, Query, Resolver } from '@nestjs/graphql';

import { AppException } from '../../../common/app-exception.js';
import { TenantContext } from '../../../tenancy/tenant-context.js';
import { CollectionDto, CollectionsService } from '../../collections/collections.service.js';
import { CollectionType } from '../types/collection.type.js';

@Resolver(() => CollectionType)
export class CollectionsResolver {
  constructor(
    private readonly collectionsService: CollectionsService,
    private readonly ctx: TenantContext,
  ) {}

  @Query(() => [CollectionType], { description: 'List collections for a store.' })
  async collections(
    @Args('storeId', { type: () => ID }) storeId: string,
  ): Promise<CollectionType[]> {
    const tenantId = this.ctx.requireTenant();
    const result = await this.collectionsService.list(tenantId, storeId);
    return result.map((c) => this.fromDto(c));
  }

  @Query(() => CollectionType, { nullable: true, description: 'Fetch a single collection by ID.' })
  async collection(
    @Args('storeId', { type: () => ID }) storeId: string,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<CollectionType | null> {
    const tenantId = this.ctx.requireTenant();
    try {
      const c = await this.collectionsService.findOne(tenantId, storeId, id);
      return this.fromDto(c);
    } catch (err) {
      if (err instanceof AppException && err.code === 'NOT_FOUND') {
        return null;
      }
      throw err;
    }
  }

  // ── Private mappers ──────────────────────────────────────────────────────

  private fromDto(c: CollectionDto): CollectionType {
    return {
      id: c.id,
      name: c.title,
      handle: c.handle,
      description: c.description,
    };
  }
}
