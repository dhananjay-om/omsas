import { Injectable, Logger } from '@nestjs/common';
import { BillingInvoice, Prisma, Subscription, SubscriptionPlan, SubscriptionStatus } from '@prisma/client';
import { PrismaClientKnownRequestError, Decimal } from '@prisma/client/runtime/library';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { ChangePlanDto, CreatePlanDto, SubscribeDto, UpdatePlanDto } from './dto/index.js';

// ---------------------------------------------------------------------------
// Response-DTO shapes
// ---------------------------------------------------------------------------

export interface PlanDto {
  id: string;
  name: string;
  handle: string;
  price_monthly: string;
  price_yearly: string;
  features: Record<string, unknown>;
  max_products: number;
  max_stores: number;
  trial_days: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionDto {
  id: string;
  tenant_id: string;
  plan_id: string;
  plan: PlanDto;
  status: SubscriptionStatus;
  billing_interval: string;
  current_period_start: string;
  current_period_end: string;
  trial_ends_at: string | null;
  gateway: string | null;
  gateway_subscription_id: string | null;
  cancelled_at: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
  updated_at: string;
}

export interface InvoiceDto {
  id: string;
  tenant_id: string;
  subscription_id: string | null;
  amount: string;
  status: string;
  period_start: string;
  period_end: string;
  paid_at: string | null;
  gateway_invoice_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

type SubscriptionWithPlan = Subscription & { plan: SubscriptionPlan };

// Days to add for each billing interval
const INTERVAL_DAYS: Record<string, number> = {
  monthly: 30,
  yearly: 365,
};

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(private readonly prisma: PrismaService) {}

  // -------------------------------------------------------------------------
  // Plans — super-admin operations (bypass RLS)
  // -------------------------------------------------------------------------

  async listPlans(): Promise<PlanDto[]> {
    return this.prisma.withTenantContext(null, async (tx) => {
      const plans = await tx.subscriptionPlan.findMany({
        where: { is_active: true },
        orderBy: { created_at: 'asc' },
      });
      return plans.map((p) => this.toPlanDto(p));
    });
  }

  async createPlan(dto: CreatePlanDto): Promise<PlanDto> {
    return this.prisma.withTenantContext(null, async (tx) => {
      // Check handle uniqueness explicitly for a cleaner error
      const existing = await tx.subscriptionPlan.findUnique({ where: { handle: dto.handle } });
      if (existing) {
        throw new AppException('CONFLICT', 'Plan handle is already taken', { field: 'handle' });
      }

      try {
        const plan = await tx.subscriptionPlan.create({
          data: {
            name: dto.name,
            handle: dto.handle,
            price_monthly: new Decimal(dto.price_monthly),
            price_yearly: new Decimal(dto.price_yearly),
            features: (dto.features ?? {}) as Prisma.InputJsonValue,
            max_products: dto.max_products ?? 0,
            max_stores: dto.max_stores ?? 1,
            trial_days: dto.trial_days ?? 14,
          },
        });
        this.logger.log({ planId: plan.id, handle: plan.handle }, 'Plan created');
        return this.toPlanDto(plan);
      } catch (err) {
        if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
          throw new AppException('CONFLICT', 'Plan handle is already taken', { field: 'handle' });
        }
        throw err;
      }
    });
  }

  async updatePlan(id: string, dto: UpdatePlanDto): Promise<PlanDto> {
    return this.prisma.withTenantContext(null, async (tx) => {
      const plan = await tx.subscriptionPlan.findUnique({ where: { id } });
      if (!plan) {
        throw new AppException('NOT_FOUND', 'Plan not found');
      }

      if (dto.handle !== undefined && dto.handle !== plan.handle) {
        const handleTaken = await tx.subscriptionPlan.findUnique({ where: { handle: dto.handle } });
        if (handleTaken) {
          throw new AppException('CONFLICT', 'Plan handle is already taken', { field: 'handle' });
        }
      }

      try {
        const updated = await tx.subscriptionPlan.update({
          where: { id },
          data: {
            ...(dto.name !== undefined && { name: dto.name }),
            ...(dto.handle !== undefined && { handle: dto.handle }),
            ...(dto.price_monthly !== undefined && {
              price_monthly: new Decimal(dto.price_monthly),
            }),
            ...(dto.price_yearly !== undefined && {
              price_yearly: new Decimal(dto.price_yearly),
            }),
            ...(dto.features !== undefined && { features: dto.features as Prisma.InputJsonValue }),
            ...(dto.max_products !== undefined && { max_products: dto.max_products }),
            ...(dto.max_stores !== undefined && { max_stores: dto.max_stores }),
            ...(dto.trial_days !== undefined && { trial_days: dto.trial_days }),
          },
        });
        this.logger.log({ planId: id }, 'Plan updated');
        return this.toPlanDto(updated);
      } catch (err) {
        if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
          throw new AppException('CONFLICT', 'Plan handle is already taken', { field: 'handle' });
        }
        throw err;
      }
    });
  }

  async deactivatePlan(id: string): Promise<PlanDto> {
    return this.prisma.withTenantContext(null, async (tx) => {
      const plan = await tx.subscriptionPlan.findUnique({ where: { id } });
      if (!plan) {
        throw new AppException('NOT_FOUND', 'Plan not found');
      }
      const updated = await tx.subscriptionPlan.update({
        where: { id },
        data: { is_active: false },
      });
      this.logger.log({ planId: id }, 'Plan deactivated');
      return this.toPlanDto(updated);
    });
  }

  // -------------------------------------------------------------------------
  // Subscriptions — tenant-scoped operations
  // -------------------------------------------------------------------------

  async getMySubscription(tenantId: string): Promise<SubscriptionDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const subscription = await tx.subscription.findUnique({
        where: { tenant_id: tenantId },
        include: { plan: true },
      });
      if (!subscription) {
        throw new AppException('NOT_FOUND', 'No subscription found for this tenant');
      }
      return this.toSubscriptionDto(subscription);
    });
  }

  async subscribe(tenantId: string, dto: SubscribeDto): Promise<SubscriptionDto> {
    // Plans are global (no tenant_id column) — fetch with super-admin context
    const plan = await this.prisma.withTenantContext(null, async (tx) => {
      return tx.subscriptionPlan.findUnique({ where: { id: dto.plan_id } });
    });
    if (!plan || !plan.is_active) {
      throw new AppException('NOT_FOUND', 'Plan not found or is inactive');
    }

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.subscription.findUnique({ where: { tenant_id: tenantId } });

      const ACTIVE_STATUSES: SubscriptionStatus[] = [
        SubscriptionStatus.trialing,
        SubscriptionStatus.active,
        SubscriptionStatus.past_due,
        SubscriptionStatus.paused,
      ];

      if (existing && ACTIVE_STATUSES.includes(existing.status)) {
        throw new AppException('CONFLICT', 'Tenant already has an active subscription');
      }

      const now = new Date();
      const trialEndsAt = plan.trial_days > 0 ? addDays(now, plan.trial_days) : null;
      const periodEnd = addDays(now, INTERVAL_DAYS[dto.billing_interval] ?? 30);

      let subscription: SubscriptionWithPlan;

      if (existing) {
        // Re-subscribe after a completed cancellation: update the existing record
        subscription = await tx.subscription.update({
          where: { tenant_id: tenantId },
          data: {
            plan_id: plan.id,
            status: SubscriptionStatus.trialing,
            billing_interval: dto.billing_interval,
            current_period_start: now,
            current_period_end: periodEnd,
            trial_ends_at: trialEndsAt,
            gateway: null,
            gateway_subscription_id: null,
            cancelled_at: null,
            cancel_at_period_end: false,
          },
          include: { plan: true },
        });
      } else {
        subscription = await tx.subscription.create({
          data: {
            tenant_id: tenantId,
            plan_id: plan.id,
            status: SubscriptionStatus.trialing,
            billing_interval: dto.billing_interval,
            current_period_start: now,
            current_period_end: periodEnd,
            trial_ends_at: trialEndsAt,
          },
          include: { plan: true },
        });
      }

      this.logger.log({ tenantId, planId: plan.id }, 'Subscription created');
      return this.toSubscriptionDto(subscription);
    });
  }

  async changePlan(tenantId: string, dto: ChangePlanDto): Promise<SubscriptionDto> {
    // Fetch the new plan with super-admin context (global resource)
    const plan = await this.prisma.withTenantContext(null, async (tx) => {
      return tx.subscriptionPlan.findUnique({ where: { id: dto.plan_id } });
    });
    if (!plan || !plan.is_active) {
      throw new AppException('NOT_FOUND', 'Plan not found or is inactive');
    }

    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const subscription = await tx.subscription.findUnique({ where: { tenant_id: tenantId } });
      if (!subscription) {
        throw new AppException('NOT_FOUND', 'No subscription found for this tenant');
      }
      if (subscription.status === SubscriptionStatus.cancelled) {
        throw new AppException('UNPROCESSABLE', 'Cannot change plan on a cancelled subscription');
      }

      const now = new Date();
      const periodEnd = addDays(now, INTERVAL_DAYS[dto.billing_interval] ?? 30);

      const updated = await tx.subscription.update({
        where: { tenant_id: tenantId },
        data: {
          plan_id: plan.id,
          billing_interval: dto.billing_interval,
          current_period_start: now,
          current_period_end: periodEnd,
        },
        include: { plan: true },
      });

      this.logger.log({ tenantId, newPlanId: plan.id }, 'Subscription plan changed');
      return this.toSubscriptionDto(updated);
    });
  }

  async cancel(tenantId: string): Promise<SubscriptionDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const subscription = await tx.subscription.findUnique({ where: { tenant_id: tenantId } });
      if (!subscription) {
        throw new AppException('NOT_FOUND', 'No subscription found for this tenant');
      }
      if (subscription.status === SubscriptionStatus.cancelled) {
        throw new AppException('CONFLICT', 'Subscription is already cancelled');
      }
      if (subscription.cancel_at_period_end) {
        throw new AppException('CONFLICT', 'Subscription is already scheduled for cancellation');
      }

      const updated = await tx.subscription.update({
        where: { tenant_id: tenantId },
        data: {
          cancel_at_period_end: true,
          cancelled_at: new Date(),
        },
        include: { plan: true },
      });

      this.logger.log({ tenantId }, 'Subscription scheduled for cancellation');
      return this.toSubscriptionDto(updated);
    });
  }

  async resume(tenantId: string): Promise<SubscriptionDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const subscription = await tx.subscription.findUnique({ where: { tenant_id: tenantId } });
      if (!subscription) {
        throw new AppException('NOT_FOUND', 'No subscription found for this tenant');
      }
      if (!subscription.cancel_at_period_end) {
        throw new AppException('CONFLICT', 'Subscription is not scheduled for cancellation');
      }
      if (subscription.current_period_end < new Date()) {
        throw new AppException(
          'UNPROCESSABLE',
          'Subscription period has already ended and cannot be resumed',
        );
      }

      const updated = await tx.subscription.update({
        where: { tenant_id: tenantId },
        data: {
          cancel_at_period_end: false,
          cancelled_at: null,
        },
        include: { plan: true },
      });

      this.logger.log({ tenantId }, 'Subscription cancellation reversed');
      return this.toSubscriptionDto(updated);
    });
  }

  // -------------------------------------------------------------------------
  // Invoices
  // -------------------------------------------------------------------------

  async listInvoices(tenantId: string): Promise<InvoiceDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const invoices = await tx.billingInvoice.findMany({
        where: { tenant_id: tenantId },
        orderBy: { created_at: 'desc' },
      });
      return invoices.map((i) => this.toInvoiceDto(i));
    });
  }

  /**
   * Internal method used by billing workers / cron jobs to record an invoice
   * for a completed billing cycle.
   */
  async createInvoice(
    tenantId: string,
    subscriptionId: string | null,
    amount: number,
    period_start: Date,
    period_end: Date,
  ): Promise<InvoiceDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const invoice = await tx.billingInvoice.create({
        data: {
          tenant_id: tenantId,
          subscription_id: subscriptionId,
          amount: new Decimal(amount),
          status: 'draft',
          period_start,
          period_end,
          metadata: {} as Prisma.InputJsonValue,
        },
      });
      this.logger.log({ tenantId, invoiceId: invoice.id, amount }, 'Invoice created');
      return this.toInvoiceDto(invoice);
    });
  }

  // -------------------------------------------------------------------------
  // Private mapping helpers
  // -------------------------------------------------------------------------

  private toPlanDto(plan: SubscriptionPlan): PlanDto {
    return {
      id: plan.id,
      name: plan.name,
      handle: plan.handle,
      price_monthly: plan.price_monthly.toString(),
      price_yearly: plan.price_yearly.toString(),
      features: plan.features as Record<string, unknown>,
      max_products: plan.max_products,
      max_stores: plan.max_stores,
      trial_days: plan.trial_days,
      is_active: plan.is_active,
      created_at: plan.created_at.toISOString(),
      updated_at: plan.updated_at.toISOString(),
    };
  }

  private toSubscriptionDto(sub: SubscriptionWithPlan): SubscriptionDto {
    return {
      id: sub.id,
      tenant_id: sub.tenant_id,
      plan_id: sub.plan_id,
      plan: this.toPlanDto(sub.plan),
      status: sub.status,
      billing_interval: sub.billing_interval,
      current_period_start: sub.current_period_start.toISOString(),
      current_period_end: sub.current_period_end.toISOString(),
      trial_ends_at: sub.trial_ends_at?.toISOString() ?? null,
      gateway: sub.gateway ?? null,
      gateway_subscription_id: sub.gateway_subscription_id ?? null,
      cancelled_at: sub.cancelled_at?.toISOString() ?? null,
      cancel_at_period_end: sub.cancel_at_period_end,
      created_at: sub.created_at.toISOString(),
      updated_at: sub.updated_at.toISOString(),
    };
  }

  private toInvoiceDto(invoice: BillingInvoice): InvoiceDto {
    return {
      id: invoice.id,
      tenant_id: invoice.tenant_id,
      subscription_id: invoice.subscription_id ?? null,
      amount: invoice.amount.toString(),
      status: invoice.status,
      period_start: invoice.period_start.toISOString(),
      period_end: invoice.period_end.toISOString(),
      paid_at: invoice.paid_at?.toISOString() ?? null,
      gateway_invoice_id: invoice.gateway_invoice_id ?? null,
      metadata: invoice.metadata as Record<string, unknown>,
      created_at: invoice.created_at.toISOString(),
    };
  }
}
