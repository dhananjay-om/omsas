import { z } from 'zod';

export const ThemeConfigFieldSchema = z.object({
  type: z.enum(['color', 'select', 'boolean', 'text', 'font']),
  default: z.union([z.string(), z.boolean()]),
  label: z.string(),
  options: z.array(z.string()).optional(),
});
export type ThemeConfigField = z.infer<typeof ThemeConfigFieldSchema>;

export const ThemeConfigSectionSchema = z.record(ThemeConfigFieldSchema);
export type ThemeConfigSection = z.infer<typeof ThemeConfigSectionSchema>;

export const ThemeConfigSchemaSchema = z.object({
  colors: ThemeConfigSectionSchema.optional(),
  typography: ThemeConfigSectionSchema.optional(),
  layout: ThemeConfigSectionSchema.optional(),
  content: ThemeConfigSectionSchema.optional(),
});
export type ThemeConfigSchema = z.infer<typeof ThemeConfigSchemaSchema>;

export const ThemeSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  thumbnail_url: z.string().nullable(),
  preview_url: z.string().nullable(),
  version: z.string(),
  config_schema: ThemeConfigSchemaSchema,
  is_default: z.boolean(),
  created_at: z.string(),
});
export type Theme = z.infer<typeof ThemeSchema>;

export const ThemeCustomizationsSchema = z.object({
  colors: z.record(z.string()).optional(),
  typography: z.object({
    heading_font: z.string().optional(),
    body_font: z.string().optional(),
    base_size: z.string().optional(),
  }).optional(),
  layout: z.object({
    max_width: z.string().optional(),
    header_style: z.string().optional(),
    product_grid_columns: z.string().optional(),
    show_breadcrumbs: z.boolean().optional(),
  }).optional(),
  content: z.object({
    hero_title: z.string().optional(),
    hero_subtitle: z.string().optional(),
    hero_button_text: z.string().optional(),
  }).optional(),
});
export type ThemeCustomizations = z.infer<typeof ThemeCustomizationsSchema>;

export const StoreThemeSchema = z.object({
  id: z.string().uuid(),
  store_id: z.string().uuid(),
  theme_id: z.string().uuid(),
  is_active: z.boolean(),
  customizations: ThemeCustomizationsSchema,
  published_customizations: ThemeCustomizationsSchema,
  installed_at: z.string(),
  published_at: z.string().nullable(),
  theme: ThemeSchema,
});
export type StoreTheme = z.infer<typeof StoreThemeSchema>;

export const CreateThemeSchema = z.object({
  slug: z.string().min(1).max(80),
  name: z.string().min(1).max(160),
  description: z.string().optional(),
  thumbnail_url: z.string().url().optional(),
  preview_url: z.string().url().optional(),
  version: z.string().optional(),
  config_schema: ThemeConfigSchemaSchema.optional(),
  is_default: z.boolean().optional(),
});
export type CreateTheme = z.infer<typeof CreateThemeSchema>;
