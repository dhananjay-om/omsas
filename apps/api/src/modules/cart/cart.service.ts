import { Injectable, Logger } from '@nestjs/common';
import { Cart, CartItem, CartStatus, DiscountType } from '@prisma/client';
import { PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { AddCartItemDto, ApplyDiscountDto, CreateCartDto, UpdateCartItemDto } from './dto/index.js';

// ---- Output DTO interfaces ----

export interface CartItemDto {
  id: string;
  cart_id: string;
  tenant_id: string;
  product_id: string;
  variant_id: string;
  quantity: number;
  price: string;
  title: string;
  variant_title: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CartDto {
  id: string;
  tenant_id: string;
  store_id: string;
  customer_id: string | null;
  session_id: string;
  email: string | null;
  status: CartStatus;
  discount_code: string | null;
  discount_amount: string;
  subtotal: string;
  tax_amount: string;
  shipping_amount: string;
  total: string;
  notes: string | null;
  metadata: Record<string, unknown>;
  abandoned_at: string | null;
  created_at: string;
  updated_at: string;
  items: CartItemDto[];
}

// ---- Internal Prisma payload shape ----

type CartWithItems = Cart & { items: CartItem[] };

@Injectable()
export class CartService {
  private readonly logger = new Logger(CartService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findOrCreate(tenantId: string, storeId: string, dto: CreateCartDto): Promise<CartDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.cart.findFirst({
        where: {
          tenant_id: tenantId,
          store_id: storeId,
          session_id: dto.session_id,
          status: CartStatus.open,
        },
        include: { items: true },
      });

      if (existing) {
        return this.toDto(existing as CartWithItems);
      }

      const created = await tx.cart.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          customer_id: dto.customer_id ?? null,
          session_id: dto.session_id,
          email: dto.email ?? null,
          status: CartStatus.open,
        },
        include: { items: true },
      });

      this.logger.log({ cartId: created.id, storeId }, 'Cart created');
      return this.toDto(created as CartWithItems);
    });
  }

  async getCart(tenantId: string, storeId: string, cartId: string): Promise<CartDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const cart = await tx.cart.findFirst({
        where: { id: cartId, tenant_id: tenantId, store_id: storeId },
        include: { items: true },
      });

      if (!cart) {
        throw new AppException('NOT_FOUND', 'Cart not found');
      }

      return this.toDto(cart as CartWithItems);
    });
  }

  async addItem(
    tenantId: string,
    storeId: string,
    cartId: string,
    dto: AddCartItemDto,
  ): Promise<CartDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertCartOpen(tx, tenantId, storeId, cartId);

      const existingItem = await tx.cartItem.findUnique({
        where: { cart_id_variant_id: { cart_id: cartId, variant_id: dto.variant_id } },
      });

      if (existingItem) {
        await tx.cartItem.update({
          where: { id: existingItem.id },
          data: {
            quantity: existingItem.quantity + dto.quantity,
            price: dto.price,
            title: dto.title,
            variant_title: dto.variant_title ?? null,
            image_url: dto.image_url ?? null,
          },
        });
      } else {
        await tx.cartItem.create({
          data: {
            cart_id: cartId,
            tenant_id: tenantId,
            product_id: dto.product_id,
            variant_id: dto.variant_id,
            quantity: dto.quantity,
            price: dto.price,
            title: dto.title,
            variant_title: dto.variant_title ?? null,
            image_url: dto.image_url ?? null,
          },
        });
      }

      await this.recalculateTotals(tx, cartId);

      const cart = await tx.cart.findUniqueOrThrow({
        where: { id: cartId },
        include: { items: true },
      });

      return this.toDto(cart as CartWithItems);
    });
  }

  async updateItem(
    tenantId: string,
    storeId: string,
    cartId: string,
    variantId: string,
    dto: UpdateCartItemDto,
  ): Promise<CartDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertCartOpen(tx, tenantId, storeId, cartId);

      const item = await tx.cartItem.findUnique({
        where: { cart_id_variant_id: { cart_id: cartId, variant_id: variantId } },
      });

      if (!item) {
        throw new AppException('NOT_FOUND', 'Cart item not found');
      }

      if (dto.quantity === 0) {
        await tx.cartItem.delete({ where: { id: item.id } });
      } else {
        await tx.cartItem.update({
          where: { id: item.id },
          data: { quantity: dto.quantity },
        });
      }

      await this.recalculateTotals(tx, cartId);

      const cart = await tx.cart.findUniqueOrThrow({
        where: { id: cartId },
        include: { items: true },
      });

      return this.toDto(cart as CartWithItems);
    });
  }

  async removeItem(
    tenantId: string,
    storeId: string,
    cartId: string,
    variantId: string,
  ): Promise<CartDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertCartOpen(tx, tenantId, storeId, cartId);

      const item = await tx.cartItem.findUnique({
        where: { cart_id_variant_id: { cart_id: cartId, variant_id: variantId } },
      });

      if (!item) {
        throw new AppException('NOT_FOUND', 'Cart item not found');
      }

      await tx.cartItem.delete({ where: { id: item.id } });

      await this.recalculateTotals(tx, cartId);

      const cart = await tx.cart.findUniqueOrThrow({
        where: { id: cartId },
        include: { items: true },
      });

      return this.toDto(cart as CartWithItems);
    });
  }

  async applyDiscount(
    tenantId: string,
    storeId: string,
    cartId: string,
    dto: ApplyDiscountDto,
  ): Promise<CartDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const cart = await tx.cart.findFirst({
        where: { id: cartId, tenant_id: tenantId, store_id: storeId, status: CartStatus.open },
        include: { items: true },
      });

      if (!cart) {
        throw new AppException('NOT_FOUND', 'Cart not found');
      }

      const subtotal = (cart as CartWithItems).items.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0,
      );

      // Validate the discount code inline within the same transaction
      const now = new Date();
      const upperCode = dto.code.toUpperCase();

      const discountCode = await tx.discountCode.findFirst({
        where: { tenant_id: tenantId, store_id: storeId, code: upperCode },
      });

      if (!discountCode) {
        throw new AppException('NOT_FOUND', 'Discount code not found');
      }
      if (!discountCode.is_active) {
        throw new AppException('VALIDATION_ERROR', 'Discount code is not active', {
          field: 'code',
        });
      }
      if (discountCode.starts_at !== null && discountCode.starts_at > now) {
        throw new AppException('VALIDATION_ERROR', 'Discount code is not yet valid', {
          field: 'code',
        });
      }
      if (discountCode.ends_at !== null && discountCode.ends_at < now) {
        throw new AppException('VALIDATION_ERROR', 'Discount code has expired', { field: 'code' });
      }
      if (
        discountCode.usage_limit !== null &&
        discountCode.usage_count >= discountCode.usage_limit
      ) {
        throw new AppException(
          'VALIDATION_ERROR',
          'Discount code usage limit has been reached',
          { field: 'code' },
        );
      }
      if (
        discountCode.min_order_amount !== null &&
        subtotal < Number(discountCode.min_order_amount)
      ) {
        throw new AppException(
          'VALIDATION_ERROR',
          `Order subtotal must be at least ${discountCode.min_order_amount.toString()} to use this discount`,
          { field: 'code' },
        );
      }

      const discountAmount = this.calcDiscountAmount(
        discountCode.type,
        Number(discountCode.value),
        subtotal,
      );
      const total = Math.max(0, subtotal - discountAmount);

      const updated = await tx.cart.update({
        where: { id: cartId },
        data: {
          discount_code: discountCode.code,
          discount_amount: discountAmount.toFixed(2),
          subtotal: subtotal.toFixed(2),
          total: total.toFixed(2),
        },
        include: { items: true },
      });

      this.logger.log({ cartId, code: upperCode }, 'Discount code applied to cart');
      return this.toDto(updated as CartWithItems);
    });
  }

  async removeDiscount(tenantId: string, storeId: string, cartId: string): Promise<CartDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertCartOpen(tx, tenantId, storeId, cartId);

      const items = await tx.cartItem.findMany({
        where: { cart_id: cartId },
        select: { price: true, quantity: true },
      });

      const subtotal = items.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0,
      );

      const updated = await tx.cart.update({
        where: { id: cartId },
        data: {
          discount_code: null,
          discount_amount: '0',
          subtotal: subtotal.toFixed(2),
          total: subtotal.toFixed(2),
        },
        include: { items: true },
      });

      this.logger.log({ cartId }, 'Discount removed from cart');
      return this.toDto(updated as CartWithItems);
    });
  }

  // ---- Private helpers ----

  /**
   * Recalculate and persist subtotal and total for a cart within an active transaction.
   * Preserves the existing discount_amount already stored on the cart.
   * tax_amount and shipping_amount remain unchanged (calculated in later phases).
   */
  private async recalculateTotals(tx: PrismaClient, cartId: string): Promise<void> {
    const [items, cart] = await Promise.all([
      tx.cartItem.findMany({
        where: { cart_id: cartId },
        select: { price: true, quantity: true },
      }),
      tx.cart.findUnique({
        where: { id: cartId },
        select: { discount_amount: true },
      }),
    ]);

    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0,
    );

    const discountAmount = cart ? Number(cart.discount_amount) : 0;
    const total = Math.max(0, subtotal - discountAmount);

    await tx.cart.update({
      where: { id: cartId },
      data: {
        subtotal: subtotal.toFixed(2),
        total: total.toFixed(2),
      },
    });
  }

  private async assertCartOpen(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
    cartId: string,
  ): Promise<void> {
    const cart = await tx.cart.findFirst({
      where: { id: cartId, tenant_id: tenantId, store_id: storeId, status: CartStatus.open },
      select: { id: true },
    });
    if (!cart) {
      throw new AppException('NOT_FOUND', 'Cart not found');
    }
  }

  private calcDiscountAmount(type: DiscountType, value: number, subtotal: number): number {
    switch (type) {
      case DiscountType.percentage:
        return (value / 100) * subtotal;
      case DiscountType.fixed_amount:
        return Math.min(value, subtotal);
      case DiscountType.free_shipping:
        // Free-shipping discounts apply to shipping in a later phase.
        return 0;
      default:
        return 0;
    }
  }

  private toItemDto(item: CartItem): CartItemDto {
    return {
      id: item.id,
      cart_id: item.cart_id,
      tenant_id: item.tenant_id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
      price: item.price.toString(),
      title: item.title,
      variant_title: item.variant_title,
      image_url: item.image_url,
      created_at: item.created_at.toISOString(),
      updated_at: item.updated_at.toISOString(),
    };
  }

  private toDto(cart: CartWithItems): CartDto {
    return {
      id: cart.id,
      tenant_id: cart.tenant_id,
      store_id: cart.store_id,
      customer_id: cart.customer_id,
      session_id: cart.session_id,
      email: cart.email,
      status: cart.status,
      discount_code: cart.discount_code,
      discount_amount: cart.discount_amount.toString(),
      subtotal: cart.subtotal.toString(),
      tax_amount: cart.tax_amount.toString(),
      shipping_amount: cart.shipping_amount.toString(),
      total: cart.total.toString(),
      notes: cart.notes,
      metadata: (cart.metadata ?? {}) as Record<string, unknown>,
      abandoned_at: cart.abandoned_at?.toISOString() ?? null,
      created_at: cart.created_at.toISOString(),
      updated_at: cart.updated_at.toISOString(),
      items: cart.items.map((item) => this.toItemDto(item)),
    };
  }
}
