import { Controller, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';

import { AppException } from '../../common/app-exception.js';
import { Public } from '../auth/jwt-auth.guard.js';

import { PaymentsService } from './payments.service.js';

/**
 * Public webhook receiver for payment gateway callbacks.
 * No auth guard — signature verification is performed inside the service.
 */
@ApiTags('webhooks')
@Controller({ path: 'webhooks', version: '1' })
export class PaymentsWebhookController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Public()
  @Post('stripe')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Receive Stripe webhook events' })
  async handleStripe(@Req() req: RawBodyRequest<Request>) {
    const signature = req.headers['stripe-signature'];
    if (!signature || typeof signature !== 'string') {
      throw new AppException('VALIDATION_ERROR', 'Missing stripe-signature header');
    }

    const rawBody = req.rawBody;
    if (!rawBody) {
      throw new AppException(
        'INTERNAL_ERROR',
        'Raw body not available — ensure rawBody:true is set in NestFactory.create()',
      );
    }

    return this.paymentsService.handleStripeWebhook(rawBody, signature);
  }
}
