import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { CapturePaymentDto, CreatePaymentIntentDto } from './dto/index.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'payments', version: '1' })
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly ctx: TenantContext,
  ) {}

  @Post('intents')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a payment intent' })
  create(@Body() body: CreatePaymentIntentDto) {
    const tenantId = this.ctx.requireTenant();
    return this.paymentsService.create(tenantId, body);
  }

  @Post('intents/:id/capture')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Capture a previously authorised payment intent' })
  capture(@Param('id') id: string, @Body() body: CapturePaymentDto) {
    const tenantId = this.ctx.requireTenant();
    return this.paymentsService.capture(tenantId, id, body.partial_amount);
  }

  @Post('intents/:id/refund')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refund a succeeded payment intent' })
  refund(@Param('id') id: string, @Body() body: CapturePaymentDto) {
    const tenantId = this.ctx.requireTenant();
    return this.paymentsService.refund(tenantId, id, body.partial_amount);
  }

  @Post('intents/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a pending or processing payment intent' })
  cancel(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.paymentsService.cancel(tenantId, id);
  }

  @Get('orders/:orderId/intents')
  @ApiOperation({ summary: 'List all payment intents for an order' })
  listByOrder(@Param('orderId') orderId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.paymentsService.listByOrder(tenantId, orderId);
  }
}
