import { z } from 'zod';

export const ThemeColorsSchema = z.object({
  primary:    z.string().default('#6366f1'),
  secondary:  z.string().default('#f43f5e'),
  accent:     z.string().default('#8b5cf6'),
  background: z.string().default('#ffffff'),
  surface:    z.string().default('#f9fafb'),
  text:       z.string().default('#111827'),
  muted:      z.string().default('#6b7280'),
  border:     z.string().default('#e5e7eb'),
});

export const ThemeTypographySchema = z.object({
  heading_font:   z.string().default('Inter'),
  body_font:      z.string().default('Inter'),
  base_size:      z.string().default('16'),
  heading_weight: z.string().default('700'),
  body_weight:    z.string().default('400'),
  letter_spacing: z.string().default('0'),
});

export const ThemeHeaderSchema = z.object({
  show_announcement_bar: z.boolean().default(true),
  announcement_text:     z.string().default('Free shipping on orders over ₹999'),
  logo_url:              z.string().nullable().default(null),
  logo_width:            z.number().default(140),
  sticky_header:         z.boolean().default(true),
  show_search:           z.boolean().default(true),
  show_cart_count:       z.boolean().default(true),
  nav_layout:            z.string().default('horizontal'),
});

export const ThemeSettingsSchema = z.object({
  colors:     ThemeColorsSchema.default({}),
  typography: ThemeTypographySchema.default({}),
  header:     ThemeHeaderSchema.default({}),
  home:       z.record(z.unknown()).default({}),
  product:    z.record(z.unknown()).default({}),
  category:   z.record(z.unknown()).default({}),
  footer:     z.record(z.unknown()).default({}),
  checkout:   z.record(z.unknown()).default({}),
}).default({});

export type ThemeSettings = z.infer<typeof ThemeSettingsSchema>;
export type ThemeColors = z.infer<typeof ThemeColorsSchema>;
export type ThemeHeader = z.infer<typeof ThemeHeaderSchema>;

export const ThemeSectionSchema = z.object({
  id:       z.string(),
  type:     z.string(),
  visible:  z.boolean(),
  label:    z.string(),
  settings: z.record(z.unknown()),
});
export type ThemeSection = z.infer<typeof ThemeSectionSchema>;

export const ThemeBannerSchema = z.object({
  id:               z.string().uuid(),
  image_url:        z.string(),
  mobile_image_url: z.string().nullable(),
  title:            z.string().nullable(),
  subtitle:         z.string().nullable(),
  cta_text:         z.string().nullable(),
  cta_url:          z.string().nullable(),
  text_position:    z.string(),
  overlay_opacity:  z.number(),
  position:         z.number(),
  is_active:        z.boolean(),
});
export type ThemeBanner = z.infer<typeof ThemeBannerSchema>;

export const StoreThemeConfigSchema = z.object({
  theme_slug:  z.string(),
  theme_name:  z.string(),
  settings:    ThemeSettingsSchema,
  sections:    z.record(z.array(ThemeSectionSchema)).default({}),
  custom_css:  z.string().nullable(),
  banners:     z.array(ThemeBannerSchema).default([]),
});
export type StoreThemeConfig = z.infer<typeof StoreThemeConfigSchema>;

export const DEFAULT_THEME_COLORS: ThemeColors = {
  primary: '#6366f1', secondary: '#f43f5e', accent: '#8b5cf6',
  background: '#ffffff', surface: '#f9fafb', text: '#111827',
  muted: '#6b7280', border: '#e5e7eb',
};
