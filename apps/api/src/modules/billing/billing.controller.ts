import {
  Body,
  Controller,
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
import { SuperAdminGuard } from '../admin/super-admin.guard.js';

import { BillingService } from './billing.service.js';
import { ChangePlanDto, CreatePlanDto, SubscribeDto, UpdatePlanDto } from './dto/index.js';

// ---------------------------------------------------------------------------
// Plans controller — super-admin only
// ---------------------------------------------------------------------------

@ApiTags('billing')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@Controller({ path: 'admin/billing/plans', version: '1' })
export class BillingPlansController {
  constructor(private readonly billingService: BillingService) {}

  @Get()
  @ApiOperation({ summary: 'List all active subscription plans (super-admin)' })
  listPlans() {
    return this.billingService.listPlans();
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new subscription plan (super-admin)' })
  createPlan(@Body() body: CreatePlanDto) {
    return this.billingService.createPlan(body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a subscription plan (super-admin)' })
  updatePlan(@Param('id') id: string, @Body() body: UpdatePlanDto) {
    return this.billingService.updatePlan(id, body);
  }

  @Post(':id/deactivate')
  @ApiOperation({ summary: 'Deactivate a subscription plan (super-admin)' })
  deactivatePlan(@Param('id') id: string) {
    return this.billingService.deactivatePlan(id);
  }
}

// ---------------------------------------------------------------------------
// Billing controller — tenant user
// ---------------------------------------------------------------------------

@ApiTags('billing')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'billing', version: '1' })
export class BillingController {
  constructor(
    private readonly billingService: BillingService,
    private readonly ctx: TenantContext,
  ) {}

  @Get('plans')
  @ApiOperation({ summary: 'List available subscription plans' })
  listAvailablePlans() {
    return this.billingService.listPlans();
  }

  @Get('subscription')
  @ApiOperation({ summary: "Get the current tenant's subscription" })
  getMySubscription() {
    const tenantId = this.ctx.requireTenant();
    return this.billingService.getMySubscription(tenantId);
  }

  @Post('subscribe')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Subscribe the current tenant to a plan (alias)' })
  subscribeAlias(@Body() body: SubscribeDto) {
    return this.billingService.subscribe(this.ctx.requireTenant(), body);
  }

  @Post('cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel the current subscription (alias)' })
  cancelAlias() {
    return this.billingService.cancel(this.ctx.requireTenant());
  }

  @Post('subscription/subscribe')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Subscribe the current tenant to a plan' })
  subscribe(@Body() body: SubscribeDto) {
    const tenantId = this.ctx.requireTenant();
    return this.billingService.subscribe(tenantId, body);
  }

  @Post('subscription/change-plan')
  @ApiOperation({ summary: "Change the current tenant's subscription plan" })
  changePlan(@Body() body: ChangePlanDto) {
    const tenantId = this.ctx.requireTenant();
    return this.billingService.changePlan(tenantId, body);
  }

  @Post('subscription/cancel')
  @ApiOperation({ summary: 'Schedule the current subscription for cancellation at period end' })
  cancel() {
    const tenantId = this.ctx.requireTenant();
    return this.billingService.cancel(tenantId);
  }

  @Post('subscription/resume')
  @ApiOperation({ summary: 'Resume a subscription scheduled for cancellation' })
  resume() {
    const tenantId = this.ctx.requireTenant();
    return this.billingService.resume(tenantId);
  }

  @Get('invoices')
  @ApiOperation({ summary: "List the current tenant's billing invoices" })
  listInvoices() {
    const tenantId = this.ctx.requireTenant();
    return this.billingService.listInvoices(tenantId);
  }
}
