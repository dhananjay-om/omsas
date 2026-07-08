/**
 * Onboarding DTOs
 *
 * No request-body DTOs are required for onboarding endpoints — step keys arrive
 * as path parameters and are validated in OnboardingService.  The constants
 * below are exported here so they can be reused in tests without importing from
 * the service layer.
 */

export const ONBOARDING_STEPS = [
  'create_store',
  'add_product',
  'set_up_payments',
  'customize_theme',
  'add_domain',
  'launch_store',
] as const;

export type OnboardingStepKey = (typeof ONBOARDING_STEPS)[number];

export const STEP_LABELS: Record<OnboardingStepKey, string> = {
  create_store: 'Create your first store',
  add_product: 'Add a product',
  set_up_payments: 'Set up payments',
  customize_theme: 'Customize your theme',
  add_domain: 'Add a custom domain',
  launch_store: 'Launch your store',
};
