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
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import {
  CreateAddressDto,
  CreateCustomerDto,
  ListCustomersQueryDto,
  UpdateAddressDto,
  UpdateCustomerDto,
} from './dto/index.js';
import { CustomersService } from './customers.service.js';

@ApiTags('customers')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/customers', version: '1' })
export class CustomersController {
  constructor(
    private readonly customersService: CustomersService,
    private readonly ctx: TenantContext,
  ) {}

  // ---- Customers ----

  @Get()
  @ApiOperation({ summary: 'List customers for a store' })
  list(@Param('storeId') storeId: string, @Query() query: ListCustomersQueryDto) {
    const tenantId = this.ctx.requireTenant();
    return this.customersService.list(tenantId, storeId, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a customer' })
  create(@Param('storeId') storeId: string, @Body() body: CreateCustomerDto) {
    const tenantId = this.ctx.requireTenant();
    return this.customersService.create(tenantId, storeId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a customer by ID' })
  findOne(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.customersService.findOne(tenantId, storeId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a customer' })
  update(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdateCustomerDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.customersService.update(tenantId, storeId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a customer' })
  async remove(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    await this.customersService.remove(tenantId, storeId, id);
  }

  // ---- Orders ----

  @Get(':id/orders')
  @ApiOperation({ summary: 'List orders for a customer' })
  listOrders(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.customersService.listOrdersByCustomer(tenantId, storeId, id);
  }

  // ---- Addresses ----

  @Get(':id/addresses')
  @ApiOperation({ summary: 'List addresses for a customer' })
  listAddresses(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.customersService.listAddresses(tenantId, id);
  }

  @Post(':id/addresses')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add an address to a customer' })
  createAddress(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: CreateAddressDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.customersService.createAddress(tenantId, storeId, id, body);
  }

  @Patch(':id/addresses/:addressId')
  @ApiOperation({ summary: 'Update a customer address' })
  updateAddress(
    @Param('id') id: string,
    @Param('addressId') addressId: string,
    @Body() body: UpdateAddressDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.customersService.updateAddress(tenantId, id, addressId, body);
  }

  @Delete(':id/addresses/:addressId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a customer address' })
  async deleteAddress(@Param('id') id: string, @Param('addressId') addressId: string) {
    const tenantId = this.ctx.requireTenant();
    await this.customersService.deleteAddress(tenantId, id, addressId);
  }
}
