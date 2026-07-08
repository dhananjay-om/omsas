const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';

export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
}

export interface ThemeTypography {
  heading_font: string;
  body_font: string;
  base_size: string;
  heading_weight: string;
  body_weight: string;
  letter_spacing: string;
}

export interface ThemeHeader {
  show_announcement_bar: boolean;
  announcement_text: string;
  logo_url: string | null;
  logo_width: number;
  sticky_header: boolean;
  show_search: boolean;
  show_cart_count: boolean;
  nav_layout: string;
}

export interface ThemeSection {
  id: string;
  type: string;
  visible: boolean;
  label: string;
  settings: Record<string, unknown>;
}

export interface ThemeBanner {
  id: string;
  image_url: string;
  mobile_image_url: string | null;
  title: string | null;
  subtitle: string | null;
  cta_text: string | null;
  cta_url: string | null;
  text_position: string;
  overlay_opacity: number;
  position: number;
  is_active: boolean;
}

export interface StoreThemeConfig {
  theme_slug: string;
  theme_name: string;
  settings: {
    colors: ThemeColors;
    typography: ThemeTypography;
    header: ThemeHeader;
    home: Record<string, unknown>;
    product: Record<string, unknown>;
    category: Record<string, unknown>;
    footer: Record<string, unknown>;
    checkout: Record<string, unknown>;
  };
  sections: Record<string, ThemeSection[]>;
  custom_css: string | null;
  banners: ThemeBanner[];
}

export const DEFAULT_COLORS: ThemeColors = {
  primary: '#6366f1',
  secondary: '#f43f5e',
  accent: '#8b5cf6',
  background: '#ffffff',
  surface: '#f9fafb',
  text: '#111827',
  muted: '#6b7280',
  border: '#e5e7eb',
};

export async function getStoreThemeConfig(handle: string): Promise<StoreThemeConfig | null> {
  try {
    const res = await fetch(`${API}/api/storefront/v1/${handle}/theme-config`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const json = await res.json() as { data?: StoreThemeConfig };
    return json.data ?? null;
  } catch {
    return null;
  }
}

export function buildCssVars(config: StoreThemeConfig | null): string {
  const colors = config?.settings?.colors ?? DEFAULT_COLORS;
  const typo = config?.settings?.typography;
  const parts: string[] = [
    `--color-primary: ${colors.primary}`,
    `--color-secondary: ${colors.secondary}`,
    `--color-accent: ${colors.accent}`,
    // Both aliases for backward compat with existing storefront pages
    `--color-bg: ${colors.background}`,
    `--color-background: ${colors.background}`,
    `--color-surface: ${colors.surface}`,
    `--color-text: ${colors.text}`,
    `--color-muted: ${colors.muted}`,
    `--color-border: ${colors.border}`,
    `--max-width: 1280px`,
  ];
  if (typo) {
    parts.push(`--font-heading: '${typo.heading_font}', sans-serif`);
    parts.push(`--font-body: '${typo.body_font}', sans-serif`);
    parts.push(`--font-size-base: ${typo.base_size}px`);
    parts.push(`--font-base-size: ${typo.base_size}px`);
    parts.push(`--font-weight-heading: ${typo.heading_weight}`);
  }
  return parts.join(';\n  ');
}

export function buildGoogleFontUrl(config: StoreThemeConfig | null): string | null {
  const typo = config?.settings?.typography;
  if (!typo) return null;
  const fonts = new Set(
    [typo.heading_font, typo.body_font].filter((f): f is string => Boolean(f) && f !== 'system'),
  );
  if (fonts.size === 0) return null;
  const families = [...fonts]
    .map(f => `family=${encodeURIComponent(f)}:wght@400;500;600;700`)
    .join('&');
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}
