import { z } from 'zod';

export const OnboardingStepSchema = z.object({
  key: z.string(),
  label: z.string(),
  completed: z.boolean(),
  completed_at: z.string().nullable(),
});
export type OnboardingStep = z.infer<typeof OnboardingStepSchema>;

export const OnboardingChecklistSchema = z.object({
  steps: z.array(OnboardingStepSchema),
  completion_percentage: z.number().int(),
});
export type OnboardingChecklist = z.infer<typeof OnboardingChecklistSchema>;
