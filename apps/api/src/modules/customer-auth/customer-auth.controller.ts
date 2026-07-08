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
  Req,
  UseGuards,
  VERSION_NEUTRAL,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { Public } from '../auth/jwt-auth.guard.js';

import { CustomerJwtGuard } from './customer-auth.guard.js';
import { CustomerAuthService } from './customer-auth.service.js';
import {
  ChangeCustomerPasswordDto,
  CustomerAddressInputDto,
  CustomerForgotPasswordDto,
  CustomerLoginDto,
  CustomerRegisterDto,
  CustomerResetPasswordDto,
  UpdateCustomerAddressInputDto,
  UpdateCustomerProfileDto,
} from './dto/index.js';

@ApiTags('customer-auth')
@Controller({ path: 'storefront/v1', version: VERSION_NEUTRAL })
export class CustomerAuthController {
  constructor(private readonly customerAuth: CustomerAuthService) {}

  // ── Public auth routes ────────────────────────────────────────────────────

  @Public()
  @Post(':storeHandle/account/register')
  @ApiOperation({ summary: 'Register a new customer account' })
  register(@Param('storeHandle') storeHandle: string, @Body() body: CustomerRegisterDto) {
    return this.customerAuth.register(storeHandle, body);
  }

  @Public()
  @Post(':storeHandle/account/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login as a customer' })
  login(@Param('storeHandle') storeHandle: string, @Body() body: CustomerLoginDto) {
    return this.customerAuth.login(storeHandle, body);
  }

  @Public()
  @Post(':storeHandle/account/forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request a password reset link' })
  forgotPassword(
    @Param('storeHandle') storeHandle: string,
    @Body() body: CustomerForgotPasswordDto,
  ) {
    return this.customerAuth
      .forgotPassword(storeHandle, body)
      .then(() => ({ message: 'If an account with that email exists, a reset link has been sent.' }));
  }

  @Public()
  @Post(':storeHandle/account/reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset customer password using a token' })
  resetPassword(
    @Param('storeHandle') _storeHandle: string,
    @Body() body: CustomerResetPasswordDto,
  ) {
    return this.customerAuth
      .resetPassword(body)
      .then(() => ({ message: 'Password updated successfully.' }));
  }

  // ── Authenticated profile routes ──────────────────────────────────────────

  @Public()
  @UseGuards(CustomerJwtGuard)
  @ApiBearerAuth()
  @Get(':storeHandle/account/profile')
  @ApiOperation({ summary: 'Get customer profile' })
  getProfile(@Req() req: Request) {
    const { tenantId, storeId, customerId } = req.customer!;
    return this.customerAuth.getProfile(tenantId, storeId, customerId);
  }

  @Public()
  @UseGuards(CustomerJwtGuard)
  @ApiBearerAuth()
  @Patch(':storeHandle/account/profile')
  @ApiOperation({ summary: 'Update customer profile' })
  updateProfile(@Req() req: Request, @Body() body: UpdateCustomerProfileDto) {
    const { tenantId, storeId, customerId } = req.customer!;
    return this.customerAuth.updateProfile(tenantId, storeId, customerId, body);
  }

  @Public()
  @UseGuards(CustomerJwtGuard)
  @ApiBearerAuth()
  @Post(':storeHandle/account/change-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Change customer password' })
  changePassword(@Req() req: Request, @Body() body: ChangeCustomerPasswordDto) {
    const { tenantId, customerId } = req.customer!;
    return this.customerAuth
      .changePassword(tenantId, customerId, body)
      .then(() => ({ message: 'Password updated.' }));
  }

  // ── Orders ────────────────────────────────────────────────────────────────

  @Public()
  @UseGuards(CustomerJwtGuard)
  @ApiBearerAuth()
  @Get(':storeHandle/account/orders')
  @ApiOperation({ summary: 'List customer orders' })
  listOrders(@Req() req: Request) {
    const { tenantId, storeId, customerId } = req.customer!;
    return this.customerAuth.listOrders(tenantId, storeId, customerId, { page: 1, limit: 50 });
  }

  @Public()
  @UseGuards(CustomerJwtGuard)
  @ApiBearerAuth()
  @Get(':storeHandle/account/orders/:orderId')
  @ApiOperation({ summary: 'Get a single order detail' })
  getOrderDetail(@Req() req: Request, @Param('orderId') orderId: string) {
    const { tenantId, storeId, customerId } = req.customer!;
    return this.customerAuth.getOrderDetail(tenantId, storeId, customerId, orderId);
  }

  @Public()
  @UseGuards(CustomerJwtGuard)
  @ApiBearerAuth()
  @Post(':storeHandle/account/orders/:orderId/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a customer order' })
  cancelOrder(
    @Req() req: Request,
    @Param('orderId') orderId: string,
    @Body() body: { reason?: string },
  ) {
    const { tenantId, storeId, customerId } = req.customer!;
    return this.customerAuth.cancelOrder(tenantId, storeId, customerId, orderId, body.reason);
  }

  // ── Addresses ─────────────────────────────────────────────────────────────

  @Public()
  @UseGuards(CustomerJwtGuard)
  @ApiBearerAuth()
  @Get(':storeHandle/account/checkout-addresses')
  @ApiOperation({ summary: 'Get saved addresses for checkout autofill' })
  checkoutAddresses(@Req() req: Request) {
    const { tenantId, customerId } = req.customer!;
    return this.customerAuth.listAddresses(tenantId, customerId);
  }

  @Public()
  @UseGuards(CustomerJwtGuard)
  @ApiBearerAuth()
  @Get(':storeHandle/account/addresses')
  @ApiOperation({ summary: 'List customer addresses' })
  listAddresses(@Req() req: Request) {
    const { tenantId, customerId } = req.customer!;
    return this.customerAuth.listAddresses(tenantId, customerId);
  }

  @Public()
  @UseGuards(CustomerJwtGuard)
  @ApiBearerAuth()
  @Post(':storeHandle/account/addresses')
  @ApiOperation({ summary: 'Add a customer address' })
  createAddress(@Req() req: Request, @Body() body: CustomerAddressInputDto) {
    const { tenantId, storeId, customerId } = req.customer!;
    return this.customerAuth.createAddress(tenantId, storeId, customerId, body);
  }

  @Public()
  @UseGuards(CustomerJwtGuard)
  @ApiBearerAuth()
  @Patch(':storeHandle/account/addresses/:addressId')
  @ApiOperation({ summary: 'Update a customer address' })
  updateAddress(
    @Req() req: Request,
    @Param('addressId') addressId: string,
    @Body() body: UpdateCustomerAddressInputDto,
  ) {
    const { tenantId, customerId } = req.customer!;
    return this.customerAuth.updateAddress(tenantId, customerId, addressId, body);
  }

  @Public()
  @UseGuards(CustomerJwtGuard)
  @ApiBearerAuth()
  @Delete(':storeHandle/account/addresses/:addressId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a customer address' })
  deleteAddress(@Req() req: Request, @Param('addressId') addressId: string) {
    const { tenantId, customerId } = req.customer!;
    return this.customerAuth.deleteAddress(tenantId, customerId, addressId);
  }
}
