import { Injectable, Logger } from '@nestjs/common';
import { Customer, CustomerAddress, Prisma } from '@prisma/client';
import { PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import {
  CreateAddressDto,
  CreateCustomerDto,
  ListCustomersQueryDto,
  UpdateAddressDto,
  UpdateCustomerDto,
} from './dto/index.js';

// ---- Output DTO interfaces ----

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

export interface CustomerDto {
  id: string;
  tenant_id: string;
  store_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  accepts_marketing: boolean;
  tags: string[];
  notes: string | null;
  total_orders: number;
  total_spent: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CustomerDetailDto extends CustomerDto {
  addresses: CustomerAddressDto[];
}

export interface OrderSummaryDto {
  id: string;
  order_number: number;
  status: string;
  payment_method: string;
  total: string;
  currency: string;
  created_at: string;
  line_item_count: number;
}

export interface CustomerListResult {
  data: CustomerDto[];
  meta: { total: number; page: number; limit: number };
}

// ---- Internal Prisma payload shape ----

type CustomerWithAddresses = Customer & { addresses: CustomerAddress[] };

@Injectable()
export class CustomersService {
  private readonly logger = new Logger(CustomersService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ---- Customers ----

  async list(
    tenantId: string,
    storeId: string,
    query: ListCustomersQueryDto,
  ): Promise<CustomerListResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStoreExists(tx, tenantId, storeId);

      const page = query.page ?? 1;
      const limit = query.limit ?? 25;
      const skip = (page - 1) * limit;

      const where: Prisma.CustomerWhereInput = {
        tenant_id: tenantId,
        store_id: storeId,
        deleted_at: null,
        ...(query.search !== undefined && {
          OR: [
            { email: { contains: query.search, mode: Prisma.QueryMode.insensitive } },
            { first_name: { contains: query.search, mode: Prisma.QueryMode.insensitive } },
            { last_name: { contains: query.search, mode: Prisma.QueryMode.insensitive } },
          ],
        }),
      };

      const [total, customers] = await Promise.all([
        tx.customer.count({ where }),
        tx.customer.findMany({
          where,
          skip,
          take: limit,
          orderBy: { created_at: 'desc' },
        }),
      ]);

      return {
        data: customers.map((c) => this.toDto(c)),
        meta: { total, page, limit },
      };
    });
  }

  async findOne(tenantId: string, storeId: string, id: string): Promise<CustomerDetailDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const customer = await tx.customer.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        include: {
          addresses: { orderBy: [{ is_default: 'desc' }, { created_at: 'asc' }] },
        },
      });

      if (!customer) {
        throw new AppException('NOT_FOUND', 'Customer not found');
      }

      return this.toDetailDto(customer as CustomerWithAddresses);
    });
  }

  async create(
    tenantId: string,
    storeId: string,
    dto: CreateCustomerDto,
  ): Promise<CustomerDetailDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStoreExists(tx, tenantId, storeId);

      const emailTaken = await tx.customer.findFirst({
        where: { store_id: storeId, email: dto.email, deleted_at: null },
        select: { id: true },
      });
      if (emailTaken) {
        throw new AppException(
          'CONFLICT',
          'A customer with this email already exists in the store',
          { field: 'email' },
        );
      }

      const customer = await tx.customer.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          email: dto.email,
          first_name: dto.first_name,
          last_name: dto.last_name,
          phone: dto.phone,
          accepts_marketing: dto.accepts_marketing ?? false,
          tags: dto.tags ?? [],
          notes: dto.notes,
        },
        include: {
          addresses: { orderBy: [{ is_default: 'desc' }, { created_at: 'asc' }] },
        },
      });

      this.logger.log({ customerId: customer.id, storeId }, 'Customer created');
      return this.toDetailDto(customer as CustomerWithAddresses);
    });
  }

  async update(
    tenantId: string,
    storeId: string,
    id: string,
    dto: UpdateCustomerDto,
  ): Promise<CustomerDetailDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.customer.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        select: { id: true, email: true },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Customer not found');
      }

      if (dto.email !== undefined && dto.email !== existing.email) {
        const emailTaken = await tx.customer.findFirst({
          where: { store_id: storeId, email: dto.email, deleted_at: null, id: { not: id } },
          select: { id: true },
        });
        if (emailTaken) {
          throw new AppException(
            'CONFLICT',
            'A customer with this email already exists in the store',
            { field: 'email' },
          );
        }
      }

      const customer = await tx.customer.update({
        where: { id },
        data: {
          ...(dto.email !== undefined && { email: dto.email }),
          ...(dto.first_name !== undefined && { first_name: dto.first_name }),
          ...(dto.last_name !== undefined && { last_name: dto.last_name }),
          ...(dto.phone !== undefined && { phone: dto.phone }),
          ...(dto.accepts_marketing !== undefined && { accepts_marketing: dto.accepts_marketing }),
          ...(dto.tags !== undefined && { tags: dto.tags }),
          ...(dto.notes !== undefined && { notes: dto.notes }),
        },
        include: {
          addresses: { orderBy: [{ is_default: 'desc' }, { created_at: 'asc' }] },
        },
      });

      this.logger.log({ customerId: id, patch: Object.keys(dto) }, 'Customer updated');
      return this.toDetailDto(customer as CustomerWithAddresses);
    });
  }

  async remove(tenantId: string, storeId: string, id: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const customer = await tx.customer.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        select: { id: true },
      });
      if (!customer) {
        throw new AppException('NOT_FOUND', 'Customer not found');
      }

      await tx.customer.update({ where: { id }, data: { deleted_at: new Date() } });
      this.logger.log({ customerId: id }, 'Customer soft-deleted');
    });
  }

  // ---- Orders ----

  async listOrdersByCustomer(
    tenantId: string,
    storeId: string,
    customerId: string,
  ): Promise<OrderSummaryDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertCustomerExists(tx, tenantId, storeId, customerId);
      const orders = await tx.order.findMany({
        where: { customer_id: customerId, tenant_id: tenantId, store_id: storeId },
        include: { _count: { select: { line_items: true } } },
        orderBy: { created_at: 'desc' },
        take: 50,
      });
      return orders.map((o) => ({
        id: o.id,
        order_number: o.order_number,
        status: o.status,
        payment_method: o.payment_method,
        total: o.total.toString(),
        currency: o.currency,
        created_at: o.created_at.toISOString(),
        line_item_count: o._count.line_items,
      }));
    });
  }

  // ---- Addresses ----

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
    dto: CreateAddressDto,
  ): Promise<CustomerAddressDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertCustomerExists(tx, tenantId, storeId, customerId);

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
          address2: dto.address2,
          city: dto.city,
          country_code: dto.country_code,
          first_name: dto.first_name,
          last_name: dto.last_name,
          company: dto.company,
          province: dto.province,
          zip: dto.zip,
          phone: dto.phone,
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
    dto: UpdateAddressDto,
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

  // ---- Private helpers ----

  private async assertStoreExists(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
  ): Promise<void> {
    const store = await tx.store.findFirst({
      where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      select: { id: true },
    });
    if (!store) {
      throw new AppException('NOT_FOUND', 'Store not found');
    }
  }

  private async assertCustomerExists(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
    customerId: string,
  ): Promise<void> {
    const customer = await tx.customer.findFirst({
      where: { id: customerId, tenant_id: tenantId, store_id: storeId, deleted_at: null },
      select: { id: true },
    });
    if (!customer) {
      throw new AppException('NOT_FOUND', 'Customer not found');
    }
  }

  private toDto(c: Customer): CustomerDto {
    return {
      id: c.id,
      tenant_id: c.tenant_id,
      store_id: c.store_id,
      email: c.email,
      first_name: c.first_name,
      last_name: c.last_name,
      phone: c.phone,
      accepts_marketing: c.accepts_marketing,
      tags: Array.isArray(c.tags) ? (c.tags as string[]) : [],
      notes: c.notes,
      total_orders: c.total_orders,
      total_spent: c.total_spent.toString(),
      created_at: c.created_at.toISOString(),
      updated_at: c.updated_at.toISOString(),
      deleted_at: c.deleted_at?.toISOString() ?? null,
    };
  }

  private toDetailDto(c: CustomerWithAddresses): CustomerDetailDto {
    return {
      ...this.toDto(c),
      addresses: c.addresses.map((a) => this.toAddressDto(a)),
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
