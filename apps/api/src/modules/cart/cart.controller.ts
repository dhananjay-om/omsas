import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import {
  AddCartItemDto,
  ApplyDiscountDto,
  CreateCartDto,
  UpdateCartItemDto,
} from './dto/index.js';
import { CartService } from './cart.service.js';

@ApiTags('cart')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/cart', version: '1' })
export class CartController {
  constructor(
    private readonly cartService: CartService,
    private readonly ctx: TenantContext,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Find or create an open cart for a session' })
  findOrCreate(@Param('storeId') storeId: string, @Body() body: CreateCartDto) {
    const tenantId = this.ctx.requireTenant();
    return this.cartService.findOrCreate(tenantId, storeId, body);
  }

  @Get(':cartId')
  @ApiOperation({ summary: 'Get a cart by ID including its items' })
  getCart(@Param('storeId') storeId: string, @Param('cartId') cartId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.cartService.getCart(tenantId, storeId, cartId);
  }

  @Post(':cartId/items')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add an item to the cart (upserts by variant)' })
  addItem(
    @Param('storeId') storeId: string,
    @Param('cartId') cartId: string,
    @Body() body: AddCartItemDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.cartService.addItem(tenantId, storeId, cartId, body);
  }

  @Patch(':cartId/items/:variantId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update item quantity; quantity=0 removes the item' })
  updateItem(
    @Param('storeId') storeId: string,
    @Param('cartId') cartId: string,
    @Param('variantId') variantId: string,
    @Body() body: UpdateCartItemDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.cartService.updateItem(tenantId, storeId, cartId, variantId, body);
  }

  @Delete(':cartId/items/:variantId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove an item from the cart' })
  removeItem(
    @Param('storeId') storeId: string,
    @Param('cartId') cartId: string,
    @Param('variantId') variantId: string,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.cartService.removeItem(tenantId, storeId, cartId, variantId);
  }

  @Post(':cartId/discount')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Apply a discount code to the cart' })
  applyDiscount(
    @Param('storeId') storeId: string,
    @Param('cartId') cartId: string,
    @Body() body: ApplyDiscountDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.cartService.applyDiscount(tenantId, storeId, cartId, body);
  }

  @Delete(':cartId/discount')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove the applied discount code from the cart' })
  removeDiscount(@Param('storeId') storeId: string, @Param('cartId') cartId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.cartService.removeDiscount(tenantId, storeId, cartId);
  }
}
