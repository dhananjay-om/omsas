import { Injectable, Logger } from '@nestjs/common';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import {
  ONBOARDING_STEPS,
  STEP_LABELS,
  type OnboardingStepKey,
} from './dto/index.js';

// Steps that can be auto-detected from actual data
const AUTO_DETECT_STEPS: ReadonlyArray<OnboardingStepKey> = [
  'create_store',
  'add_product',
  'set_up_payments',
] as const;

export interface OnboardingStepDto {
  key: OnboardingStepKey;
  label: string;
  completed: boolean;
  completed_at: string | null;
}

export interface OnboardingStepsResult {
  steps: OnboardingStepDto[];
  completion_percentage: number;
}

@Injectable()
export class OnboardingService {
  private readonly logger = new Logger(OnboardingService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getSteps(tenantId: string): Promise<OnboardingStepsResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      // 1. Fetch persisted step records for this tenant
      const existing = await tx.onboardingStep.findMany({
        where: { tenant_id: tenantId },
      });

      const stepMap = new Map(existing.map((s) => [s.step_key, s]));

      // 2. Auto-detect completion state from actual data
      const [storeCount, productCount, subscriptionCount] = await Promise.all([
        tx.store.count({ where: { tenant_id: tenantId, deleted_at: null } }),
        tx.product.count({ where: { tenant_id: tenantId, deleted_at: null } }),
        tx.subscription.count({ where: { tenant_id: tenantId } }),
      ]);

      const autoDetected = new Map<OnboardingStepKey, boolean>([
        ['create_store', storeCount > 0],
        ['add_product', productCount > 0],
        ['set_up_payments', subscriptionCount > 0],
      ]);

      // 3. Upsert auto-detected steps that are newly complete but not yet persisted
      const now = new Date();
      for (const stepKey of AUTO_DETECT_STEPS) {
        const isComplete = autoDetected.get(stepKey) ?? false;
        const persisted = stepMap.get(stepKey);
        if (isComplete && (!persisted || !persisted.completed)) {
          const upserted = await tx.onboardingStep.upsert({
            where: {
              tenant_id_step_key: { tenant_id: tenantId, step_key: stepKey },
            },
            create: {
              tenant_id: tenantId,
              step_key: stepKey,
              completed: true,
              completed_at: now,
            },
            update: { completed: true, completed_at: now },
          });
          stepMap.set(stepKey, upserted);
          this.logger.log({ tenantId, stepKey }, 'Onboarding step auto-detected as complete');
        }
      }

      // 4. Build response in canonical step order
      const steps: OnboardingStepDto[] = ONBOARDING_STEPS.map((key) => {
        const record = stepMap.get(key);
        return {
          key,
          label: STEP_LABELS[key],
          completed: record?.completed ?? false,
          completed_at: record?.completed_at?.toISOString() ?? null,
        };
      });

      const completedCount = steps.filter((s) => s.completed).length;
      const completion_percentage = Math.round(
        (completedCount / ONBOARDING_STEPS.length) * 100,
      );

      return { steps, completion_percentage };
    });
  }

  async completeStep(tenantId: string, stepKey: string): Promise<OnboardingStepDto> {
    const validKey = this.assertValidStepKey(stepKey);
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const now = new Date();
      const record = await tx.onboardingStep.upsert({
        where: {
          tenant_id_step_key: { tenant_id: tenantId, step_key: validKey },
        },
        create: {
          tenant_id: tenantId,
          step_key: validKey,
          completed: true,
          completed_at: now,
        },
        update: { completed: true, completed_at: now },
      });
      this.logger.log({ tenantId, stepKey: validKey }, 'Onboarding step marked complete');
      return {
        key: validKey,
        label: STEP_LABELS[validKey],
        completed: record.completed,
        completed_at: record.completed_at?.toISOString() ?? null,
      };
    });
  }

  async uncompleteStep(tenantId: string, stepKey: string): Promise<OnboardingStepDto> {
    const validKey = this.assertValidStepKey(stepKey);
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const record = await tx.onboardingStep.upsert({
        where: {
          tenant_id_step_key: { tenant_id: tenantId, step_key: validKey },
        },
        create: {
          tenant_id: tenantId,
          step_key: validKey,
          completed: false,
          completed_at: null,
        },
        update: { completed: false, completed_at: null },
      });
      this.logger.log({ tenantId, stepKey: validKey }, 'Onboarding step marked incomplete');
      return {
        key: validKey,
        label: STEP_LABELS[validKey],
        completed: record.completed,
        completed_at: record.completed_at?.toISOString() ?? null,
      };
    });
  }

  // ---- Private helpers ----

  private assertValidStepKey(stepKey: string): OnboardingStepKey {
    if (!(ONBOARDING_STEPS as readonly string[]).includes(stepKey)) {
      throw new AppException('VALIDATION_ERROR', `Invalid step key: "${stepKey}"`, {
        field: 'stepKey',
      });
    }
    return stepKey as OnboardingStepKey;
  }
}
