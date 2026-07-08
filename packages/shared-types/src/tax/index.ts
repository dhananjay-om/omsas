import { z } from 'zod';

export const TaxConfigSchema = z.object({
  id: z.string().uuid(),
  gstin: z.string().nullable(),
  legal_name: z.string().nullable(),
  origin_state_code: z.string(),
  is_composition: z.boolean(),
  composition_rate: z.number().nullable(),
  prices_include_tax: z.boolean(),
  show_tax_on_storefront: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type TaxConfig = z.infer<typeof TaxConfigSchema>;

export const TaxRateSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  hsn_code: z.string(),
  rate: z.number(),
  is_default: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type TaxRate = z.infer<typeof TaxRateSchema>;

export const IndianStateSchema = z.object({
  code: z.string(),
  name: z.string(),
  gstin_prefix: z.string(),
});
export type IndianState = z.infer<typeof IndianStateSchema>;

export const CreateTaxRateSchema = z.object({
  name: z.string(),
  hsn_code: z.string(),
  rate: z.number(),
  is_default: z.boolean().optional(),
});
export type CreateTaxRateRequest = z.infer<typeof CreateTaxRateSchema>;

export const UpdateTaxConfigSchema = z.object({
  gstin: z.string().optional(),
  legal_name: z.string().optional(),
  origin_state_code: z.string(),
  is_composition: z.boolean().optional(),
  composition_rate: z.number().optional(),
  prices_include_tax: z.boolean().optional(),
  show_tax_on_storefront: z.boolean().optional(),
});
export type UpdateTaxConfigRequest = z.infer<typeof UpdateTaxConfigSchema>;

export const TaxPreviewResultSchema = z.object({
  tax_type: z.enum(['CGST_SGST', 'IGST', 'EXEMPT']),
  cgst_total: z.number(),
  sgst_total: z.number(),
  igst_total: z.number(),
  tax_total: z.number(),
  lines: z.array(
    z.object({
      hsn_code: z.string(),
      tax_rate: z.number(),
      taxable_amount: z.number(),
      cgst_amount: z.number(),
      sgst_amount: z.number(),
      igst_amount: z.number(),
      tax_amount: z.number(),
    }),
  ),
});
export type TaxPreviewResult = z.infer<typeof TaxPreviewResultSchema>;
