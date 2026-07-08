import { Injectable, Logger } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { CustomerAddress } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';
import { JwtService } from '../auth/jwt.service.js';
import { PasswordService } from '../auth/password.service.js';

import {
  ChangeCustomerPasswordDto,
  CustomerAddressInputDto,
  CustomerForgotPasswordDto,
  CustomerLoginDto,
  CustomerOrdersQueryDto,
  CustomerRegisterDto,
  CustomerResetPasswordDto,
  UpdateCustomerAddressInputDto,
  UpdateCustomerProfileDto,
} from './dto/index.js';

// ---------------------------------------------------------------------------
// Output DTOs
// ---------------------------------------------------------------------------

export interface CustomerProfileDto {
  id: string;
  store_id: string;
  tenant_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  accepts_marketing: boolean;
  total_orders: number;
  total_spent: string;
  created_at: string;
  updated_at: string;
}

export interface CustomerAddressDto {
  id: string;
  customer_id: string;
  tenant_id: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  address1: string;
  address2: string | null;
  city: string;
  province: string | null;
  country_code: string;
  zip: string | null;
  phone: string | null;
  is_default: boolean;
  created_at: string;
}

export interface CustomerTokenDto {
  access_token: string;
  expires_in: number;
  customer: CustomerProfileDto;
}

export interface CustomerOrderListDto {
  data: CustomerOrderDto[];
  meta: { total: number; page: number; limit: number };
}

export interface CustomerOrderDto {
  id: string;
  order_number: number;
  status: string;
  payment_method: string;
  total: string;
  currency: string;
  created_at: string;
  line_items: { title: string; quantity: number; price: string }[];
}

// ---------------------------------------------------------------------------
// Internal store context
// ---------------------------------------------------------------------------

interface StoreContext {
  storeId: string;
  tenantId: string;
}

// ---------------------------------------------------------------------------
// Reset token TTL
// ---------------------------------------------------------------------------

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

@Injectable()
export class CustomerAuthService {
  private readonly logger = new Logger(CustomerAuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly passwordService: PasswordService,
  ) {}

  // ── Store resolution ─────────────────────────────────────────────────────

  /**
   * Resolves a store by handle or UUID. Uses RLS bypass (null tenant) because
   * the tenant is not yet known at this point — store handle is globally unique.
   */
  private async findStoreByHandle(handleOrId: string): Promise<StoreContext> {
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const isUuid = UUID_REGEX.test(handleOrId);

    const store = await this.prisma.withTenantContext(null, async (tx) => {
      return tx.store.findFirst({
        where: {
          ...(isUuid
            ? { OR: [{ handle: handleOrId }, { id: handleOrId }] }
            : { handle: handleOrId }),
          deleted_at: null,
        },
        select: { id: true, tenant_id: true },
      });
    });

    if (!store) {
      throw new AppException('NOT_FOUND', 'Store not found');
    }

    return { storeId: store.id, tenantId: store.tenant_id };
  }

  // ── Registration ─────────────────────────────────────────────────────────

  async register(storeHandle: string, dto: CustomerRegisterDto): Promise<CustomerTokenDto> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      // Check for existing customer (could be a guest who checked out before)
      const existing = await tx.customer.findFirst({
        where: { store_id: storeId, email: dto.email, deleted_at: null },
        include: { auth: true },
      });

      if (existing?.auth) {
        // Full account already exists — reject
        throw new AppException(
          'EMAIL_ALREADY_REGISTERED',
          'An account with this email already exists',
          { field: 'email' },
        );
      }

      const passwordHash = await this.passwordService.hash(dto.password);

      let customer: typeof existing;

      if (existing) {
        // Guest customer exists — upgrade to full account
        customer = await tx.customer.update({
          where: { id: existing.id },
          data: {
            first_name: dto.first_name ?? existing.first_name,
            last_name: dto.last_name ?? existing.last_name,
            accepts_marketing: dto.accepts_marketing ?? existing.accepts_marketing,
          },
          include: { auth: true },
        });
      } else {
        // Brand new customer
        customer = await tx.customer.create({
          data: {
            tenant_id: tenantId,
            store_id: storeId,
            email: dto.email,
            first_name: dto.first_name ?? null,
            last_name: dto.last_name ?? null,
            accepts_marketing: dto.accepts_marketing ?? false,
          },
          include: { auth: true },
        });
      }

      // Create authentication record
      await tx.customerAuth.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          customer_id: customer!.id,
          password_hash: passwordHash,
        },
      });

      this.logger.log({ customerId: customer!.id, storeId }, 'Customer registered');

      const { token, expiresIn } = this.jwtService.signAccessToken({
        sub: customer!.id,
        tid: tenantId,
        sid: storeId,
        roles: ['customer'],
      });

      return {
        access_token: token,
        expires_in: expiresIn,
        customer: this.toProfileDto(customer!),
      };
    });
  }

  // ── Login ────────────────────────────────────────────────────────────────

  async login(storeHandle: string, dto: CustomerLoginDto): Promise<CustomerTokenDto> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const customer = await tx.customer.findFirst({
        where: { store_id: storeId, email: dto.email, deleted_at: null },
        include: { auth: true },
      });

      if (!customer || !customer.auth) {
        throw new AppException('INVALID_CREDENTIALS', 'Invalid email or password');
      }

      const passwordValid = await this.passwordService.verify(
        customer.auth.password_hash,
        dto.password,
      );

      if (!passwordValid) {
        throw new AppException('INVALID_CREDENTIALS', 'Invalid email or password');
      }

      this.logger.log({ customerId: customer.id, storeId }, 'Customer logged in');

      const { token, expiresIn } = this.jwtService.signAccessToken({
        sub: customer.id,
        tid: tenantId,
        sid: storeId,
        roles: ['customer'],
      });

      return {
        access_token: token,
        expires_in: expiresIn,
        customer: this.toProfileDto(customer),
      };
    });
  }

  // ── Profile ──────────────────────────────────────────────────────────────

  async getProfile(
    tenantId: string,
    storeId: string,
    customerId: string,
  ): Promise<CustomerProfileDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const customer = await tx.customer.findFirst({
        where: { id: customerId, tenant_id: tenantId, store_id: storeId, deleted_at: null },
      });

      if (!customer) {
        throw new AppException('NOT_FOUND', 'Customer not found');
      }

      return this.toProfileDto(customer);
    });
  }

  async updateProfile(
    tenantId: string,
    storeId: string,
    customerId: string,
    dto: UpdateCustomerProfileDto,
  ): Promise<CustomerProfileDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.customer.findFirst({
        where: { id: customerId, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        select: { id: true },
      });

      if (!existing) {
        throw new AppException('NOT_FOUND', 'Customer not found');
      }

      const customer = await tx.customer.update({
        where: { id: customerId },
        data: {
          ...(dto.first_name !== undefined && { first_name: dto.first_name }),
          ...(dto.last_name !== undefined && { last_name: dto.last_name }),
          ...(dto.phone !== undefined && { phone: dto.phone }),
          ...(dto.accepts_marketing !== undefined && {
            accepts_marketing: dto.accepts_marketing,
          }),
        },
      });

      this.logger.log({ customerId, patch: Object.keys(dto) }, 'Customer profile updated');
      return this.toProfileDto(customer);
    });
  }

  // ── Password management ──────────────────────────────────────────────────

  async changePassword(
    tenantId: string,
    customerId: string,
    dto: ChangeCustomerPasswordDto,
  ): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const auth = await tx.customerAuth.findFirst({
        where: { customer_id: customerId, tenant_id: tenantId },
      });

      if (!auth) {
        throw new AppException('NOT_FOUND', 'Customer auth record not found');
      }

      const valid = await this.passwordService.verify(auth.password_hash, dto.current_password);
      if (!valid) {
        throw new AppException('INVALID_CREDENTIALS', 'Current password is incorrect');
      }

      const newHash = await this.passwordService.hash(dto.new_password);
      await tx.customerAuth.update({
        where: { id: auth.id },
        data: { password_hash: newHash },
      });

      this.logger.log({ customerId }, 'Customer password changed');
    });
  }

  async forgotPassword(storeHandle: string, dto: CustomerForgotPasswordDto): Promise<void> {
    const { storeId, tenantId } = await this.findStoreByHandle(storeHandle);

    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const customer = await tx.customer.findFirst({
        where: { store_id: storeId, email: dto.email, deleted_at: null },
        select: { id: true },
      });

      // Always succeed to prevent email enumeration
      if (!customer) {
        return;
      }

      const auth = await tx.customerAuth.findFirst({
        where: { customer_id: customer.id, tenant_id: tenantId },
        select: { id: true },
      });

      if (!auth) {
        return;
      }

      const rawToken = randomBytes(32).toString('hex');
      const tokenHash = createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

      await tx.customerAuth.update({
        where: { id: auth.id },
        data: { reset_token: tokenHash, reset_expires: expiresAt },
      });

      // In production this would be sent via email.
      // Log the raw token in dev so it can be retrieved for testing.
      this.logger.log(
        { customerId: customer.id, storeId, rawToken },
        'Customer password reset token generated',
      );
    });
  }

  async resetPassword(dto: CustomerResetPasswordDto): Promise<void> {
    const tokenHash = createHash('sha256').update(dto.token).digest('hex');

    // Use RLS bypass to locate the auth record across tenants by token hash
    await this.prisma.withTenantContext(null, async (tx) => {
      const auth = await tx.customerAuth.findFirst({
        where: { reset_token: tokenHash },
        select: { id: true, tenant_id: true, reset_expires: true, customer_id: true },
      });

      if (!auth || !auth.reset_expires || auth.reset_expires < new Date()) {
        throw new AppException('TOKEN_INVALID', 'Reset token is invalid or has expired');
      }

      const newHash = await this.passwordService.hash(dto.new_password);

      await tx.customerAuth.update({
        where: { id: auth.id },
        data: {
          password_hash: newHash,
          reset_token: null,
          reset_expires: null,
        },
      });

      this.logger.log({ customerId: auth.customer_id }, 'Customer password reset completed');
    });
  }

  // ── Addresses ────────────────────────────────────────────────────────────

  async listAddresses(tenantId: string, customerId: string): Promise<CustomerAddressDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const addresses = await tx.customerAddress.findMany({
        where: { customer_id: customerId, tenant_id: tenantId },
        orderBy: [{ is_default: 'desc' }, { created_at: 'asc' }],
      });
      return addresses.map((a) => this.toAddressDto(a));
    });
  }

  async createAddress(
    tenantId: string,
    storeId: string,
    customerId: string,
    dto: CustomerAddressInputDto,
  ): Promise<CustomerAddressDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      // Verify customer exists in this store
      const customer = await tx.customer.findFirst({
        where: { id: customerId, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        select: { id: true },
      });
      if (!customer) {
        throw new AppException('NOT_FOUND', 'Customer not found');
      }

      if (dto.is_default === true) {
        await tx.customerAddress.updateMany({
          where: { customer_id: customerId, tenant_id: tenantId },
          data: { is_default: false },
        });
      }

      const address = await tx.customerAddress.create({
        data: {
          customer_id: customerId,
          tenant_id: tenantId,
          address1: dto.address1,
          address2: dto.address2 ?? null,
          city: dto.city,
          country_code: dto.country_code,
          first_name: dto.first_name ?? null,
          last_name: dto.last_name ?? null,
          company: dto.company ?? null,
          province: dto.province ?? null,
          zip: dto.zip ?? null,
          phone: dto.phone ?? null,
          is_default: dto.is_default ?? false,
        },
      });

      this.logger.log({ addressId: address.id, customerId }, 'Customer address created');
      return this.toAddressDto(address);
    });
  }

  async updateAddress(
    tenantId: string,
    customerId: string,
    addressId: string,
    dto: UpdateCustomerAddressInputDto,
  ): Promise<CustomerAddressDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.customerAddress.findFirst({
        where: { id: addressId, customer_id: customerId, tenant_id: tenantId },
        select: { id: true },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Address not found');
      }

      if (dto.is_default === true) {
        await tx.customerAddress.updateMany({
          where: { customer_id: customerId, tenant_id: tenantId, id: { not: addressId } },
          data: { is_default: false },
        });
      }

      const address = await tx.customerAddress.update({
        where: { id: addressId },
        data: {
          ...(dto.address1 !== undefined && { address1: dto.address1 }),
          ...(dto.address2 !== undefined && { address2: dto.address2 }),
          ...(dto.city !== undefined && { city: dto.city }),
          ...(dto.country_code !== undefined && { country_code: dto.country_code }),
          ...(dto.first_name !== undefined && { first_name: dto.first_name }),
          ...(dto.last_name !== undefined && { last_name: dto.last_name }),
          ...(dto.company !== undefined && { company: dto.company }),
          ...(dto.province !== undefined && { province: dto.province }),
          ...(dto.zip !== undefined && { zip: dto.zip }),
          ...(dto.phone !== undefined && { phone: dto.phone }),
          ...(dto.is_default !== undefined && { is_default: dto.is_default }),
        },
      });

      this.logger.log({ addressId, customerId }, 'Customer address updated');
      return this.toAddressDto(address);
    });
  }

  async deleteAddress(
    tenantId: string,
    customerId: string,
    addressId: string,
  ): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const address = await tx.customerAddress.findFirst({
        where: { id: addressId, customer_id: customerId, tenant_id: tenantId },
        select: { id: true },
      });
      if (!address) {
        throw new AppException('NOT_FOUND', 'Address not found');
      }

      await tx.customerAddress.delete({ where: { id: addressId } });
      this.logger.log({ addressId, customerId }, 'Customer address deleted');
    });
  }

  // ── Orders ───────────────────────────────────────────────────────────────

  async listOrders(
    tenantId: string,
    storeId: string,
    customerId: string,
    query: CustomerOrdersQueryDto,
  ): Promise<CustomerOrderListDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const page = query.page ?? 1;
      const limit = query.limit ?? 25;
      const skip = (page - 1) * limit;

      const where = {
        customer_id: customerId,
        store_id: storeId,
        tenant_id: tenantId,
      };

      const [total, orders] = await Promise.all([
        tx.order.count({ where }),
        tx.order.findMany({
          where,
          include: {
            line_items: { select: { id: true, title: true, quantity: true, price: true }, take: 3 },
          },
          orderBy: { created_at: 'desc' },
          skip,
          take: limit,
        }),
      ]);

      return {
        data: orders.map((o) => ({
          id: o.id,
          order_number: o.order_number,
          status: o.status,
          payment_method: o.payment_method,
          total: o.total.toFixed(2),
          currency: o.currency,
          created_at: o.created_at.toISOString(),
          line_items: o.line_items.map((li) => ({
            title: li.title,
            quantity: li.quantity,
            price: li.price.toFixed(2),
          })),
        })),
        meta: { total, page, limit },
      };
    });
  }

  async getOrderDetail(
    tenantId: string,
    storeId: string,
    customerId: string,
    orderId: string,
  ) {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, customer_id: customerId, store_id: storeId, tenant_id: tenantId },
        include: {
          line_items: { select: { id: true, title: true, variant_title: true, quantity: true, price: true } },
          fulfillments: {
            select: {
              id: true,
              status: true,
              tracking_company: true,
              tracking_number: true,
              tracking_url: true,
              shipped_at: true,
              delivered_at: true,
              estimated_delivery_date: true,
            },
          },
        },
      });
      if (!order) throw new AppException('NOT_FOUND', 'Order not found');
      return {
        id: order.id,
        order_number: order.order_number,
        status: order.status,
        payment_method: order.payment_method,
        total: order.total.toFixed(2),
        currency: order.currency,
        shipping_name: order.shipping_name,
        shipping_address1: order.shipping_address1,
        shipping_city: order.shipping_city,
        shipping_country_code: order.shipping_country_code,
        created_at: order.created_at.toISOString(),
        line_items: order.line_items.map((li) => ({
          id: li.id,
          title: li.title,
          variant_title: li.variant_title,
          quantity: li.quantity,
          price: li.price.toFixed(2),
        })),
        fulfillments: order.fulfillments.map((f) => ({
          id: f.id,
          status: f.status,
          tracking_company: f.tracking_company,
          tracking_number: f.tracking_number,
          tracking_url: f.tracking_url,
          shipped_at: f.shipped_at?.toISOString() ?? null,
          delivered_at: f.delivered_at?.toISOString() ?? null,
          estimated_delivery_date: f.estimated_delivery_date?.toISOString() ?? null,
        })),
      };
    });
  }

  async cancelOrder(
    tenantId: string,
    storeId: string,
    customerId: string,
    orderId: string,
    reason?: string,
  ) {
    const NON_CANCELLABLE = ['delivered', 'cancelled', 'refunded', 'partially_refunded', 'returned'];
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, customer_id: customerId, store_id: storeId, tenant_id: tenantId },
        select: { id: true, status: true },
      });
      if (!order) throw new AppException('NOT_FOUND', 'Order not found');
      if (NON_CANCELLABLE.includes(order.status)) {
        throw new AppException('FORBIDDEN', 'This order can no longer be cancelled');
      }
      return tx.order.update({
        where: { id: orderId },
        data: {
          status: 'cancelled',
          cancelled_at: new Date(),
          cancel_reason: reason ?? 'Customer requested cancellation',
        },
        select: { id: true, status: true, cancelled_at: true, cancel_reason: true },
      });
    });
  }

  // ── Private helpers ──────────────────────────────────────────────────────

  private toProfileDto(c: {
    id: string;
    store_id: string;
    tenant_id: string;
    email: string;
    first_name: string | null;
    last_name: string | null;
    phone: string | null;
    accepts_marketing: boolean;
    total_orders: number;
    total_spent: { toFixed(d: number): string };
    created_at: Date;
    updated_at: Date;
  }): CustomerProfileDto {
    return {
      id: c.id,
      store_id: c.store_id,
      tenant_id: c.tenant_id,
      email: c.email,
      first_name: c.first_name,
      last_name: c.last_name,
      phone: c.phone,
      accepts_marketing: c.accepts_marketing,
      total_orders: c.total_orders,
      total_spent: c.total_spent.toFixed(2),
      created_at: c.created_at.toISOString(),
      updated_at: c.updated_at.toISOString(),
    };
  }

  private toAddressDto(a: CustomerAddress): CustomerAddressDto {
    return {
      id: a.id,
      customer_id: a.customer_id,
      tenant_id: a.tenant_id,
      first_name: a.first_name,
      last_name: a.last_name,
      company: a.company,
      address1: a.address1,
      address2: a.address2,
      city: a.city,
      province: a.province,
      country_code: a.country_code,
      zip: a.zip,
      phone: a.phone,
      is_default: a.is_default,
      created_at: a.created_at.toISOString(),
    };
  }
}
