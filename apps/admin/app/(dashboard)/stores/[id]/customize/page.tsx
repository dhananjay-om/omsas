'use client';

import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import { readAccessToken } from '@/lib/sdk';

// ---- Types ---------------------------------------------------------------

interface Section {
  id: string;
  type: string;
  visible: boolean;
  label: string;
  settings: Record<string, unknown>;
}

interface ThemeBanner {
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

interface Store {
  id: string;
  handle: string;
  name: string;
}

interface SectionsData {
  home: Section[];
  product: Section[];
  category: Section[];
}

// ---- Constants -----------------------------------------------------------

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';

async function uploadLogo(storeId: string, file: File, token: string): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(
    `${API}/api/v1/stores/${storeId}/upload`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    },
  );
  const json = await res.json() as { data?: { url: string }; errors?: Array<{ message: string }> };
  if (!res.ok) throw new Error(json.errors?.[0]?.message ?? 'Upload failed');
  return json.data!.url;
}

const COLOR_FIELDS = [
  { key: 'colors.primary', label: 'Primary Color' },
  { key: 'colors.secondary', label: 'Secondary Color' },
  { key: 'colors.accent', label: 'Accent Color' },
  { key: 'colors.background', label: 'Background' },
  { key: 'colors.surface', label: 'Surface' },
  { key: 'colors.text', label: 'Text' },
  { key: 'colors.muted', label: 'Muted' },
  { key: 'colors.border', label: 'Border' },
] as const;

const FONT_OPTIONS = [
  'Inter', 'Roboto', 'Poppins', 'Lato', 'Montserrat',
  'Playfair Display', 'Raleway', 'Open Sans', 'Nunito', 'DM Sans',
];

const HEADING_WEIGHTS = ['400', '500', '600', '700', '800'];

const PAGE_LABELS: Record<string, string> = {
  home: 'Home',
  product: 'Product',
  category: 'Category',
};

// ---- API helper ----------------------------------------------------------

async function themeFetch<T>(
  method: string,
  url: string,
  token: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  if (res.status === 204) return undefined as T;
  const json = (await res.json()) as { data?: T; errors?: Array<{ message: string }> };
  if (!res.ok) throw new Error(json.errors?.[0]?.message ?? 'Request failed');
  return json.data as T;
}

// ---- Value helpers -------------------------------------------------------

function getValue(obj: Record<string, unknown>, path: string): string {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const p of parts) cur = (cur as Record<string, unknown>)?.[p];
  return typeof cur === 'string' ? cur : String(cur ?? '');
}

function getBoolValue(obj: Record<string, unknown>, path: string): boolean {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const p of parts) cur = (cur as Record<string, unknown>)?.[p];
  return cur === true || cur === 'true' || cur === 1;
}

// ---- Accordion section component ----------------------------------------

function AccordionSection({
  title,
  isOpen,
  onToggle,
  children,
}: {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium hover:bg-muted/40 transition-colors"
      >
        <span>{title}</span>
        <span className="text-xs text-muted-foreground">{isOpen ? '▴' : '▾'}</span>
      </button>
      {isOpen ? (
        <div className="border-t px-4 py-3 space-y-3 bg-background">{children}</div>
      ) : null}
    </div>
  );
}

// ---- Toggle switch -------------------------------------------------------

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus:outline-none ${
        checked ? 'bg-primary' : 'bg-muted'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

// ---- Select helper -------------------------------------------------------

function SettingSelect({
  value,
  options,
  onChange,
  className,
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`rounded border border-input bg-background px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-ring ${className ?? ''}`}
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

// ---- Main Page -----------------------------------------------------------

export default function CustomizePage() {
  const { id: storeId } = useParams<{ id: string }>();
  const router = useRouter();

  // Data state
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [sections, setSections] = useState<Record<string, Section[]>>({});
  const [banners, setBanners] = useState<ThemeBanner[]>([]);
  const [customCss, setCustomCss] = useState('');
  const [storeHandle, setStoreHandle] = useState('');

  // UI state
  const [activeTab, setActiveTab] = useState<'widgets' | 'settings' | 'options'>('settings');
  const [isDirty, setIsDirty] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [savingCss, setSavingCss] = useState(false);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [topMsg, setTopMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Accordion state (settings tab)
  const [expandedSection, setExpandedSection] = useState<string | null>('colors');

  // Widgets tab state
  const [expandedPage, setExpandedPage] = useState<string>('home');
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(null);
  const [showSlideManager, setShowSlideManager] = useState<string | null>(null);
  const [showAddSlide, setShowAddSlide] = useState(false);
  const [newSlide, setNewSlide] = useState({
    image_url: '',
    mobile_image_url: '',
    title: '',
    subtitle: '',
    cta_text: '',
    cta_url: '',
    text_position: 'center',
    overlay_opacity: 0.3,
  });
  const [savingSlide, setSavingSlide] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploadError(null);
    setLogoUploading(true);
    try {
      const token = readAccessToken();
      if (!token) return;
      const url = await uploadLogo(storeId, file, token);
      updateSetting('header.logo_url', url);
    } catch (err) {
      setLogoUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setLogoUploading(false);
      e.target.value = '';
    }
  }

  // Refs for debouncing
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sectionDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settingsRef = useRef<Record<string, unknown>>({});

  const base = `${API}/api/v1/stores/${storeId}/theme`;

  // ---- Load ---------------------------------------------------------------

  function load() {
    const token = readAccessToken();
    if (!token) return;
    setLoading(true);
    setLoadError(null);

    Promise.allSettled([
      themeFetch<Store>('GET', `${API}/api/v1/stores/${storeId}`, token),
      themeFetch<Record<string, unknown>>('GET', `${base}/settings`, token),
      themeFetch<SectionsData>('GET', `${base}/sections`, token),
      themeFetch<ThemeBanner[]>('GET', `${base}/banners`, token),
      themeFetch<{ css: string }>('GET', `${base}/css`, token),
    ]).then(([storeRes, settingsRes, sectionsRes, bannersRes, cssRes]) => {
      if (storeRes.status === 'fulfilled' && storeRes.value) {
        setStoreHandle(storeRes.value.handle);
      }
      if (settingsRes.status === 'fulfilled' && settingsRes.value) {
        const s = settingsRes.value;
        settingsRef.current = s;
        setSettings(s);
      }
      if (sectionsRes.status === 'fulfilled' && sectionsRes.value) {
        const sd = sectionsRes.value;
        setSections({
          home: sd.home ?? [],
          product: sd.product ?? [],
          category: sd.category ?? [],
        });
      }
      if (bannersRes.status === 'fulfilled' && bannersRes.value) {
        setBanners(bannersRes.value);
      }
      if (cssRes.status === 'fulfilled' && cssRes.value) {
        setCustomCss(cssRes.value.css ?? '');
      }
    }).catch((err: Error) => {
      setLoadError(err.message);
    }).finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  // ---- Settings update + debounced save -----------------------------------

  const scheduleSave = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const token = readAccessToken();
      if (!token) return;
      themeFetch<Record<string, unknown>>('PUT', `${base}/settings`, token, settingsRef.current).catch(() => {});
    }, 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base]);

  function updateSetting(path: string, value: unknown) {
    const parts = path.split('.');
    const part0 = parts[0] ?? '';
    const part1 = parts[1];
    setSettings((prev) => {
      let next: Record<string, unknown>;
      if (parts.length === 2 && part1 !== undefined) {
        const section = (prev[part0] as Record<string, unknown> | undefined) ?? {};
        next = { ...prev, [part0]: { ...section, [part1]: value } };
      } else {
        next = { ...prev, [part0]: value };
      }
      settingsRef.current = next;
      return next;
    });
    setIsDirty(true);
    scheduleSave();
  }

  // ---- Sections update + debounced save -----------------------------------

  function scheduleSectionSave(page: string, pageSections: Section[]) {
    if (sectionDebounceRef.current) clearTimeout(sectionDebounceRef.current);
    sectionDebounceRef.current = setTimeout(() => {
      const token = readAccessToken();
      if (!token) return;
      themeFetch<Section[]>('PUT', `${base}/sections/${page}`, token, { sections: pageSections }).catch(() => {});
    }, 500);
  }

  function updateSectionSetting(page: string, sectionId: string, key: string, value: unknown) {
    setSections((prev) => {
      const pageSections = (prev[page] ?? []).map((s) =>
        s.id === sectionId ? { ...s, settings: { ...s.settings, [key]: value } } : s,
      );
      scheduleSectionSave(page, pageSections);
      return { ...prev, [page]: pageSections };
    });
    setIsDirty(true);
  }

  function toggleSectionVisible(page: string, sectionId: string) {
    setSections((prev) => {
      const pageSections = (prev[page] ?? []).map((s) =>
        s.id === sectionId ? { ...s, visible: !s.visible } : s,
      );
      scheduleSectionSave(page, pageSections);
      return { ...prev, [page]: pageSections };
    });
    setIsDirty(true);
  }

  function moveSectionUp(page: string, index: number) {
    if (index === 0) return;
    setSections((prev) => {
      const arr = [...(prev[page] ?? [])];
      const a = arr[index];
      const b = arr[index - 1];
      if (a !== undefined && b !== undefined) {
        arr[index] = b;
        arr[index - 1] = a;
      }
      scheduleSectionSave(page, arr);
      return { ...prev, [page]: arr };
    });
    setIsDirty(true);
  }

  function moveSectionDown(page: string, index: number) {
    setSections((prev) => {
      const arr = [...(prev[page] ?? [])];
      if (index >= arr.length - 1) return prev;
      const a = arr[index];
      const b = arr[index + 1];
      if (a !== undefined && b !== undefined) {
        arr[index] = b;
        arr[index + 1] = a;
      }
      scheduleSectionSave(page, arr);
      return { ...prev, [page]: arr };
    });
    setIsDirty(true);
  }

  // ---- Publish / Discard --------------------------------------------------

  async function handlePublish() {
    const token = readAccessToken();
    if (!token) return;
    setPublishing(true);
    setTopMsg(null);
    try {
      await themeFetch<{ published_at: string }>('POST', `${base}/publish`, token);
      setIsDirty(false);
      setTopMsg({ type: 'success', text: 'Published successfully.' });
    } catch (err) {
      setTopMsg({ type: 'error', text: (err as Error).message ?? 'Failed to publish' });
    } finally {
      setPublishing(false);
    }
  }

  async function handleDiscard() {
    const token = readAccessToken();
    if (!token) return;
    setDiscarding(true);
    setTopMsg(null);
    try {
      await themeFetch<unknown>('POST', `${base}/discard`, token);
      // reload settings
      const fresh = await themeFetch<Record<string, unknown>>('GET', `${base}/settings`, token);
      settingsRef.current = fresh ?? {};
      setSettings(fresh ?? {});
      setIsDirty(false);
      setTopMsg({ type: 'success', text: 'Changes discarded.' });
    } catch (err) {
      setTopMsg({ type: 'error', text: (err as Error).message ?? 'Failed to discard' });
    } finally {
      setDiscarding(false);
    }
  }

  async function handleSaveCss() {
    const token = readAccessToken();
    if (!token) return;
    setSavingCss(true);
    try {
      await themeFetch<unknown>('PUT', `${base}/css`, token, { css: customCss });
      setIsDirty(true);
    } catch {
      // silent
    } finally {
      setSavingCss(false);
    }
  }

  // ---- Banner actions -----------------------------------------------------

  async function handleAddBanner() {
    const token = readAccessToken();
    if (!token || !newSlide.image_url) return;
    setSavingSlide(true);
    try {
      const banner = await themeFetch<ThemeBanner>('POST', `${base}/banners`, token, newSlide);
      setBanners((prev) => [...prev, banner]);
      setShowAddSlide(false);
      setNewSlide({
        image_url: '', mobile_image_url: '', title: '', subtitle: '',
        cta_text: '', cta_url: '', text_position: 'center', overlay_opacity: 0.3,
      });
    } catch {
      // silent
    } finally {
      setSavingSlide(false);
    }
  }

  async function handleToggleBanner(banner: ThemeBanner) {
    const token = readAccessToken();
    if (!token) return;
    try {
      const updated = await themeFetch<ThemeBanner>('PUT', `${base}/banners/${banner.id}`, token, {
        is_active: !banner.is_active,
      });
      setBanners((prev) => prev.map((b) => (b.id === banner.id ? updated : b)));
    } catch {
      // silent
    }
  }

  async function handleDeleteBanner(id: string) {
    if (!window.confirm('Delete this slide?')) return;
    const token = readAccessToken();
    if (!token) return;
    try {
      await themeFetch<void>('DELETE', `${base}/banners/${id}`, token);
      setBanners((prev) => prev.filter((b) => b.id !== id));
    } catch {
      // silent
    }
  }

  // ---- Render: Settings Tab -----------------------------------------------

  function renderSettingsTab() {
    return (
      <div className="rounded-lg border overflow-hidden">
        {/* Colors */}
        <AccordionSection
          title="Colors"
          isOpen={expandedSection === 'colors'}
          onToggle={() => setExpandedSection(expandedSection === 'colors' ? null : 'colors')}
        >
          {COLOR_FIELDS.map((field) => (
            <div key={field.key} className="flex items-center justify-between py-1">
              <label className="text-xs text-muted-foreground">{field.label}</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={getValue(settings, field.key) || '#000000'}
                  onChange={(e) => updateSetting(field.key, e.target.value)}
                  className="h-7 w-7 cursor-pointer rounded border p-0.5"
                />
                <input
                  type="text"
                  value={getValue(settings, field.key)}
                  onChange={(e) => updateSetting(field.key, e.target.value)}
                  className="w-20 rounded border border-input bg-background px-1 py-0.5 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                  maxLength={7}
                />
              </div>
            </div>
          ))}
        </AccordionSection>

        {/* Typography */}
        <AccordionSection
          title="Typography"
          isOpen={expandedSection === 'typography'}
          onToggle={() => setExpandedSection(expandedSection === 'typography' ? null : 'typography')}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-muted-foreground">Heading Font</label>
              <SettingSelect
                value={getValue(settings, 'typography.heading_font') || 'Inter'}
                options={FONT_OPTIONS}
                onChange={(v) => updateSetting('typography.heading_font', v)}
                className="w-40"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-muted-foreground">Body Font</label>
              <SettingSelect
                value={getValue(settings, 'typography.body_font') || 'Inter'}
                options={FONT_OPTIONS}
                onChange={(v) => updateSetting('typography.body_font', v)}
                className="w-40"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-muted-foreground">Base Size (px)</label>
              <input
                type="number"
                min={12}
                max={24}
                value={getValue(settings, 'typography.base_size') || '16'}
                onChange={(e) => updateSetting('typography.base_size', e.target.value)}
                className="w-20 rounded border border-input bg-background px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-muted-foreground">Heading Weight</label>
              <SettingSelect
                value={getValue(settings, 'typography.heading_weight') || '700'}
                options={HEADING_WEIGHTS}
                onChange={(v) => updateSetting('typography.heading_weight', v)}
                className="w-24"
              />
            </div>
          </div>
        </AccordionSection>

        {/* Header */}
        <AccordionSection
          title="Header"
          isOpen={expandedSection === 'header'}
          onToggle={() => setExpandedSection(expandedSection === 'header' ? null : 'header')}
        >
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={getBoolValue(settings, 'header.announcement_bar')}
                onChange={(e) => updateSetting('header.announcement_bar', e.target.checked)}
                className="h-3.5 w-3.5 rounded border-input"
              />
              Announcement Bar
            </label>
            {getBoolValue(settings, 'header.announcement_bar') ? (
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Announcement Text</label>
                <input
                  type="text"
                  value={getValue(settings, 'header.announcement_text')}
                  onChange={(e) => updateSetting('header.announcement_text', e.target.value)}
                  placeholder="Free shipping on orders over ₹999"
                  className="w-full rounded border border-input bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            ) : null}
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Logo</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="https://cdn.example.com/logo.png"
                  value={getValue(settings, 'header.logo_url')}
                  onChange={(e) => updateSetting('header.logo_url', e.target.value)}
                  className="w-full rounded border border-input bg-background px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                />
                <label
                  htmlFor="logo-upload"
                  className={`inline-flex items-center gap-1 px-2 py-1.5 rounded border border-input bg-background text-xs font-medium cursor-pointer transition-colors hover:bg-muted whitespace-nowrap ${logoUploading ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  {logoUploading ? '…' : 'Upload'}
                  <input
                    id="logo-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/svg+xml"
                    className="sr-only"
                    onChange={handleLogoUpload}
                    disabled={logoUploading}
                  />
                </label>
              </div>
              {logoUploadError && <p className="text-xs text-red-500 mt-1">{logoUploadError}</p>}
              {getValue(settings, 'header.logo_url') && (
                <img
                  src={getValue(settings, 'header.logo_url')}
                  alt="Logo preview"
                  className="mt-1 h-10 w-auto object-contain rounded border"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              )}
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-muted-foreground">Logo Width (px)</label>
              <input
                type="number"
                min={80}
                max={300}
                value={getValue(settings, 'header.logo_width') || '140'}
                onChange={(e) => updateSetting('header.logo_width', e.target.value)}
                className="w-20 rounded border border-input bg-background px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={getBoolValue(settings, 'header.sticky')}
                onChange={(e) => updateSetting('header.sticky', e.target.checked)}
                className="h-3.5 w-3.5 rounded border-input"
              />
              Sticky Header
            </label>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={getBoolValue(settings, 'header.show_search')}
                onChange={(e) => updateSetting('header.show_search', e.target.checked)}
                className="h-3.5 w-3.5 rounded border-input"
              />
              Show Search
            </label>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-muted-foreground">Nav Layout</label>
              <SettingSelect
                value={getValue(settings, 'header.nav_layout') || 'horizontal'}
                options={['horizontal', 'hamburger']}
                onChange={(v) => updateSetting('header.nav_layout', v)}
                className="w-36"
              />
            </div>
          </div>
        </AccordionSection>

        {/* Home */}
        <AccordionSection
          title="Home"
          isOpen={expandedSection === 'home'}
          onToggle={() => setExpandedSection(expandedSection === 'home' ? null : 'home')}
        >
          <div className="space-y-3">
            {[
              { path: 'home.show_hero_banner', label: 'Show Hero Banner' },
              { path: 'home.show_featured_products', label: 'Show Featured Products' },
              { path: 'home.show_collections', label: 'Show Collections' },
              { path: 'home.show_newsletter', label: 'Show Newsletter' },
            ].map((f) => (
              <label key={f.path} className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={getBoolValue(settings, f.path)}
                  onChange={(e) => updateSetting(f.path, e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-input"
                />
                {f.label}
              </label>
            ))}
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-muted-foreground">Featured Product Count</label>
              <SettingSelect
                value={getValue(settings, 'home.featured_count') || '4'}
                options={['4', '8', '12']}
                onChange={(v) => updateSetting('home.featured_count', v)}
                className="w-20"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-muted-foreground">Collection Columns</label>
              <SettingSelect
                value={getValue(settings, 'home.collection_columns') || '3'}
                options={['2', '3', '4']}
                onChange={(v) => updateSetting('home.collection_columns', v)}
                className="w-20"
              />
            </div>
          </div>
        </AccordionSection>

        {/* Product */}
        <AccordionSection
          title="Product"
          isOpen={expandedSection === 'product'}
          onToggle={() => setExpandedSection(expandedSection === 'product' ? null : 'product')}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-muted-foreground">Image Layout</label>
              <SettingSelect
                value={getValue(settings, 'product.image_layout') || 'gallery'}
                options={['gallery', 'single', 'thumbnails-left']}
                onChange={(v) => updateSetting('product.image_layout', v)}
                className="w-40"
              />
            </div>
            {[
              { path: 'product.show_breadcrumb', label: 'Show Breadcrumb' },
              { path: 'product.show_sku', label: 'Show SKU' },
              { path: 'product.show_brand', label: 'Show Brand' },
              { path: 'product.show_related', label: 'Show Related Products' },
            ].map((f) => (
              <label key={f.path} className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={getBoolValue(settings, f.path)}
                  onChange={(e) => updateSetting(f.path, e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-input"
                />
                {f.label}
              </label>
            ))}
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-muted-foreground">Related Count</label>
              <SettingSelect
                value={getValue(settings, 'product.related_count') || '4'}
                options={['4', '6', '8']}
                onChange={(v) => updateSetting('product.related_count', v)}
                className="w-20"
              />
            </div>
          </div>
        </AccordionSection>

        {/* Category */}
        <AccordionSection
          title="Category"
          isOpen={expandedSection === 'category'}
          onToggle={() => setExpandedSection(expandedSection === 'category' ? null : 'category')}
        >
          <div className="space-y-3">
            <div>
              <p className="mb-1.5 text-xs text-muted-foreground">Default Layout</p>
              <div className="flex gap-3">
                {['Grid', 'List'].map((opt) => (
                  <label key={opt} className="flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="radio"
                      name="cat-layout"
                      value={opt}
                      checked={getValue(settings, 'category.layout') === opt}
                      onChange={() => updateSetting('category.layout', opt)}
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-muted-foreground">Items Per Row</label>
              <SettingSelect
                value={getValue(settings, 'category.items_per_row') || '3'}
                options={['2', '3', '4']}
                onChange={(v) => updateSetting('category.items_per_row', v)}
                className="w-20"
              />
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={getBoolValue(settings, 'category.show_sidebar_filters')}
                onChange={(e) => updateSetting('category.show_sidebar_filters', e.target.checked)}
                className="h-3.5 w-3.5 rounded border-input"
              />
              Show Sidebar Filters
            </label>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={getBoolValue(settings, 'category.show_sort_bar')}
                onChange={(e) => updateSetting('category.show_sort_bar', e.target.checked)}
                className="h-3.5 w-3.5 rounded border-input"
              />
              Show Sort Bar
            </label>
          </div>
        </AccordionSection>

        {/* Footer */}
        <AccordionSection
          title="Footer"
          isOpen={expandedSection === 'footer'}
          onToggle={() => setExpandedSection(expandedSection === 'footer' ? null : 'footer')}
        >
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Copyright Text</label>
              <input
                type="text"
                value={getValue(settings, 'footer.copyright_text')}
                onChange={(e) => updateSetting('footer.copyright_text', e.target.value)}
                placeholder="© 2025 {store_name}. All rights reserved."
                className="w-full rounded border border-input bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={getBoolValue(settings, 'footer.show_social')}
                onChange={(e) => updateSetting('footer.show_social', e.target.checked)}
                className="h-3.5 w-3.5 rounded border-input"
              />
              Show Social Links
            </label>
            {getBoolValue(settings, 'footer.show_social') ? (
              <div className="space-y-2 pl-5">
                {[
                  { path: 'footer.instagram_url', label: 'Instagram URL' },
                  { path: 'footer.facebook_url', label: 'Facebook URL' },
                  { path: 'footer.twitter_url', label: 'Twitter URL' },
                  { path: 'footer.whatsapp', label: 'WhatsApp' },
                ].map((f) => (
                  <div key={f.path} className="space-y-0.5">
                    <label className="text-xs text-muted-foreground">{f.label}</label>
                    <input
                      type="text"
                      value={getValue(settings, f.path)}
                      onChange={(e) => updateSetting(f.path, e.target.value)}
                      className="w-full rounded border border-input bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </AccordionSection>

        {/* Custom CSS */}
        <AccordionSection
          title="Custom CSS"
          isOpen={expandedSection === 'css'}
          onToggle={() => setExpandedSection(expandedSection === 'css' ? null : 'css')}
        >
          <div className="space-y-2">
            <textarea
              rows={8}
              value={customCss}
              onChange={(e) => setCustomCss(e.target.value)}
              placeholder="/* Add custom CSS overrides */"
              className="w-full rounded border border-input bg-background px-2 py-2 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            />
            <button
              type="button"
              onClick={() => void handleSaveCss()}
              disabled={savingCss}
              className="rounded bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {savingCss ? 'Saving…' : 'Save CSS'}
            </button>
          </div>
        </AccordionSection>
      </div>
    );
  }

  // ---- Render: Section inline settings ------------------------------------

  function renderSectionSettings(page: string, section: Section) {
    const upd = (key: string, val: unknown) => updateSectionSetting(page, section.id, key, val);
    const sv = (key: string) => (section.settings[key] as string | undefined) ?? '';
    const bv = (key: string) => section.settings[key] === true || section.settings[key] === 'true';

    if (section.type === 'hero_banner') {
      return (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() =>
              setShowSlideManager(showSlideManager === section.id ? null : section.id)
            }
            className="rounded border px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
          >
            Manage Slides &rarr;
          </button>

          {showSlideManager === section.id ? (
            <div className="rounded-lg border bg-muted/20 p-3 space-y-3">
              {banners.length === 0 ? (
                <p className="text-xs text-muted-foreground">No slides yet.</p>
              ) : (
                banners.map((b, idx) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 rounded border bg-background px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">
                        Slide {idx + 1}{b.title ? ` — ${b.title}` : ''}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{b.image_url}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Toggle
                        checked={b.is_active}
                        onChange={() => void handleToggleBanner(b)}
                      />
                      <button
                        type="button"
                        onClick={() => void handleDeleteBanner(b.id)}
                        className="text-xs text-destructive hover:underline"
                      >
                        Del
                      </button>
                    </div>
                  </div>
                ))
              )}

              {!showAddSlide ? (
                <button
                  type="button"
                  onClick={() => setShowAddSlide(true)}
                  className="w-full rounded border border-dashed px-3 py-2 text-xs text-muted-foreground hover:bg-muted transition-colors"
                >
                  + Add Slide
                </button>
              ) : (
                <div className="rounded-lg border bg-background p-3 space-y-2">
                  <p className="text-xs font-medium">New Slide</p>
                  {(
                    [
                      ['image_url', 'Image URL *', 'https://'],
                      ['mobile_image_url', 'Mobile Image URL', 'https://'],
                      ['title', 'Title', 'Summer Sale'],
                      ['subtitle', 'Subtitle', 'Up to 50% off'],
                      ['cta_text', 'CTA Text', 'Shop Now'],
                      ['cta_url', 'CTA URL', '/collections/sale'],
                    ] as Array<[keyof typeof newSlide, string, string]>
                  ).map(([fieldKey, fieldLabel, fieldPlaceholder]) => (
                    <div key={fieldKey} className="space-y-0.5">
                      <label className="text-xs text-muted-foreground">{fieldLabel}</label>
                      <input
                        type="text"
                        value={String(newSlide[fieldKey] ?? '')}
                        onChange={(e) =>
                          setNewSlide((p) => ({ ...p, [fieldKey]: e.target.value }))
                        }
                        placeholder={fieldPlaceholder}
                        className="w-full rounded border border-input bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                    </div>
                  ))}
                  <div className="space-y-0.5">
                    <label className="text-xs text-muted-foreground">Text Position</label>
                    <SettingSelect
                      value={newSlide.text_position}
                      options={['left', 'center', 'right']}
                      onChange={(v) => setNewSlide((p) => ({ ...p, text_position: v }))}
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-xs text-muted-foreground">
                      Overlay Opacity ({newSlide.overlay_opacity})
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={newSlide.overlay_opacity}
                      onChange={(e) =>
                        setNewSlide((p) => ({ ...p, overlay_opacity: parseFloat(e.target.value) }))
                      }
                      className="w-full"
                    />
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      disabled={savingSlide || !newSlide.image_url}
                      onClick={() => void handleAddBanner()}
                      className="rounded bg-primary px-3 py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                      {savingSlide ? 'Saving…' : 'Save Slide'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddSlide(false)}
                      className="rounded border px-3 py-1 text-xs hover:bg-muted transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}

          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={bv('autoplay')}
              onChange={(e) => upd('autoplay', e.target.checked)}
              className="h-3.5 w-3.5 rounded border-input"
            />
            Autoplay
          </label>
          {bv('autoplay') ? (
            <div className="flex items-center gap-2">
              <label className="text-xs text-muted-foreground">Interval (sec)</label>
              <input
                type="number"
                min={3}
                max={10}
                value={sv('interval') || '5'}
                onChange={(e) => upd('interval', e.target.value)}
                className="w-16 rounded border border-input bg-background px-2 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          ) : null}
        </div>
      );
    }

    if (section.type === 'featured_products') {
      return (
        <div className="space-y-2">
          <div className="space-y-0.5">
            <label className="text-xs text-muted-foreground">Title</label>
            <input
              type="text"
              value={sv('title')}
              onChange={(e) => upd('title', e.target.value)}
              className="w-full rounded border border-input bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">Count</label>
            <SettingSelect
              value={sv('count') || '4'}
              options={['4', '8', '12']}
              onChange={(v) => upd('count', v)}
            />
          </div>
        </div>
      );
    }

    if (section.type === 'collection_grid') {
      return (
        <div className="space-y-2">
          <div className="space-y-0.5">
            <label className="text-xs text-muted-foreground">Title</label>
            <input
              type="text"
              value={sv('title')}
              onChange={(e) => upd('title', e.target.value)}
              className="w-full rounded border border-input bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">Columns</label>
            <SettingSelect
              value={sv('columns') || '3'}
              options={['2', '3', '4']}
              onChange={(v) => upd('columns', v)}
            />
          </div>
        </div>
      );
    }

    if (section.type === 'image_with_text') {
      return (
        <div className="space-y-2">
          {[
            { key: 'image_url', label: 'Image URL' },
            { key: 'heading', label: 'Heading' },
            { key: 'cta_text', label: 'CTA Text' },
            { key: 'cta_url', label: 'CTA URL' },
          ].map((f) => (
            <div key={f.key} className="space-y-0.5">
              <label className="text-xs text-muted-foreground">{f.label}</label>
              <input
                type="text"
                value={sv(f.key)}
                onChange={(e) => upd(f.key, e.target.value)}
                className="w-full rounded border border-input bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          ))}
          <div className="space-y-0.5">
            <label className="text-xs text-muted-foreground">Body</label>
            <textarea
              rows={3}
              value={sv('body')}
              onChange={(e) => upd('body', e.target.value)}
              className="w-full rounded border border-input bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">Image Side</label>
            <SettingSelect
              value={sv('image_side') || 'Left'}
              options={['Left', 'Right']}
              onChange={(v) => upd('image_side', v)}
            />
          </div>
        </div>
      );
    }

    if (section.type === 'newsletter_signup') {
      return (
        <div className="space-y-2">
          {[
            { key: 'title', label: 'Title' },
            { key: 'subtitle', label: 'Subtitle' },
            { key: 'button_text', label: 'Button Text' },
          ].map((f) => (
            <div key={f.key} className="space-y-0.5">
              <label className="text-xs text-muted-foreground">{f.label}</label>
              <input
                type="text"
                value={sv(f.key)}
                onChange={(e) => upd(f.key, e.target.value)}
                className="w-full rounded border border-input bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          ))}
        </div>
      );
    }

    if (section.type === 'trust_badges') {
      return (
        <div className="space-y-2">
          {[
            { key: 'show_shipping', label: 'Show Shipping' },
            { key: 'show_returns', label: 'Show Returns' },
            { key: 'show_secure', label: 'Show Secure' },
            { key: 'show_cod', label: 'Show COD' },
          ].map((f) => (
            <label key={f.key} className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={bv(f.key)}
                onChange={(e) => upd(f.key, e.target.checked)}
                className="h-3.5 w-3.5 rounded border-input"
              />
              {f.label}
            </label>
          ))}
        </div>
      );
    }

    if (section.type === 'text_block') {
      return (
        <div className="space-y-2">
          <div className="space-y-0.5">
            <label className="text-xs text-muted-foreground">Content</label>
            <textarea
              rows={4}
              value={sv('content')}
              onChange={(e) => upd('content', e.target.value)}
              className="w-full rounded border border-input bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">Alignment</label>
            <SettingSelect
              value={sv('alignment') || 'Left'}
              options={['Left', 'Center', 'Right']}
              onChange={(v) => upd('alignment', v)}
            />
          </div>
        </div>
      );
    }

    return <p className="text-xs text-muted-foreground">No settings for this section.</p>;
  }

  // ---- Render: Widgets Tab ------------------------------------------------

  function renderWidgetsTab() {
    return (
      <div className="space-y-2">
        {/* Page tabs */}
        <div className="flex border-b">
          {(['home', 'product', 'category'] as const).map((page) => (
            <button
              key={page}
              type="button"
              onClick={() => setExpandedPage(page)}
              className={`flex-1 py-2 text-xs font-medium transition-colors ${
                expandedPage === page
                  ? 'border-b-2 border-primary text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {PAGE_LABELS[page]}
            </button>
          ))}
        </div>

        {/* Section list */}
        <div className="space-y-1">
          {(sections[expandedPage] ?? []).map((section, idx) => (
            <div key={section.id} className="rounded-lg border bg-background overflow-hidden">
              {/* Section row */}
              <div className="flex items-center gap-1 px-3 py-2">
                {/* Eye toggle */}
                <button
                  type="button"
                  title={section.visible ? 'Hide section' : 'Show section'}
                  onClick={() => toggleSectionVisible(expandedPage, section.id)}
                  className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {section.visible ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/>
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/>
                      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/>
                      <line x1="2" x2="22" y1="2" y2="22"/>
                    </svg>
                  )}
                </button>

                {/* Label */}
                <button
                  type="button"
                  className="flex-1 text-left text-xs font-medium hover:text-primary transition-colors"
                  onClick={() =>
                    setExpandedSectionId(expandedSectionId === section.id ? null : section.id)
                  }
                >
                  {section.label || section.type}
                </button>

                {/* Reorder */}
                <div className="flex shrink-0 flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => moveSectionUp(expandedPage, idx)}
                    disabled={idx === 0}
                    className="text-muted-foreground hover:text-foreground disabled:opacity-30 text-xs leading-none"
                    title="Move up"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSectionDown(expandedPage, idx)}
                    disabled={idx === (sections[expandedPage] ?? []).length - 1}
                    className="text-muted-foreground hover:text-foreground disabled:opacity-30 text-xs leading-none"
                    title="Move down"
                  >
                    ▼
                  </button>
                </div>
              </div>

              {/* Expanded section settings */}
              {expandedSectionId === section.id ? (
                <div className="border-t bg-muted/20 px-3 py-3">
                  {renderSectionSettings(expandedPage, section)}
                </div>
              ) : null}
            </div>
          ))}

          {(sections[expandedPage] ?? []).length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No sections on this page.
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  // ---- Render: Options Tab ------------------------------------------------

  function renderOptionsTab() {
    return (
      <div className="space-y-5">
        {/* Header */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Header</p>
          <div>
            <p className="mb-1.5 text-xs text-muted-foreground">Logo Position</p>
            <div className="flex gap-3">
              {['Left', 'Center'].map((opt) => (
                <label key={opt} className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="radio"
                    name="opt-logo-pos"
                    value={opt}
                    checked={getValue(settings, 'header.logo_position') === opt}
                    onChange={() => updateSetting('header.logo_position', opt)}
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs text-muted-foreground">Navigation Style</label>
            <SettingSelect
              value={getValue(settings, 'header.nav_style') || 'Horizontal'}
              options={['Horizontal', 'Hamburger']}
              onChange={(v) => updateSetting('header.nav_style', v)}
              className="w-32"
            />
          </div>
        </div>

        {/* Home */}
        <div className="space-y-3 border-t pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Home</p>
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs text-muted-foreground">Hero Height</label>
            <SettingSelect
              value={getValue(settings, 'home.hero_height') || 'Full Screen'}
              options={['Full Screen', 'Large (600px)', 'Medium (400px)']}
              onChange={(v) => updateSetting('home.hero_height', v)}
              className="w-36"
            />
          </div>
        </div>

        {/* Product */}
        <div className="space-y-3 border-t pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Product</p>
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs text-muted-foreground">Image Layout</label>
            <SettingSelect
              value={getValue(settings, 'product.image_layout') || 'Gallery'}
              options={['Gallery', 'Single', 'Thumbnails Left']}
              onChange={(v) => updateSetting('product.image_layout', v)}
              className="w-36"
            />
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={getBoolValue(settings, 'product.show_breadcrumb')}
              onChange={(e) => updateSetting('product.show_breadcrumb', e.target.checked)}
              className="h-3.5 w-3.5 rounded border-input"
            />
            Show Breadcrumb
          </label>
        </div>

        {/* Category */}
        <div className="space-y-3 border-t pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Category</p>
          <div>
            <p className="mb-1.5 text-xs text-muted-foreground">Default View</p>
            <div className="flex gap-3">
              {['Grid', 'List'].map((opt) => (
                <label key={opt} className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="radio"
                    name="opt-cat-view"
                    value={opt}
                    checked={getValue(settings, 'category.default_view') === opt}
                    onChange={() => updateSetting('category.default_view', opt)}
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs text-muted-foreground">Items Per Row</label>
            <SettingSelect
              value={getValue(settings, 'category.items_per_row') || '3'}
              options={['2', '3', '4']}
              onChange={(v) => updateSetting('category.items_per_row', v)}
              className="w-20"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs text-muted-foreground">Sidebar Position</label>
            <SettingSelect
              value={getValue(settings, 'category.sidebar_position') || 'Left'}
              options={['Left', 'Right', 'Hidden']}
              onChange={(v) => updateSetting('category.sidebar_position', v)}
              className="w-24"
            />
          </div>
        </div>

        {/* Checkout */}
        <div className="space-y-3 border-t pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Checkout</p>
          {[
            { path: 'checkout.show_order_summary', label: 'Show Order Summary' },
            { path: 'checkout.allow_coupon', label: 'Allow Coupon Code' },
            { path: 'checkout.show_trust_badges', label: 'Show Trust Badges' },
          ].map((f) => (
            <label key={f.path} className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={getBoolValue(settings, f.path)}
                onChange={(e) => updateSetting(f.path, e.target.checked)}
                className="h-3.5 w-3.5 rounded border-input"
              />
              {f.label}
            </label>
          ))}
        </div>

        {/* Mobile */}
        <div className="space-y-3 border-t pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Mobile</p>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={getBoolValue(settings, 'mobile.show_bottom_nav')}
              onChange={(e) => updateSetting('mobile.show_bottom_nav', e.target.checked)}
              className="h-3.5 w-3.5 rounded border-input"
            />
            Show Bottom Nav Bar
          </label>
        </div>
      </div>
    );
  }

  // ---- Main render --------------------------------------------------------

  const previewUrl = storeHandle
    ? `http://localhost:3001/${storeHandle}`
    : '';

  return (
    <div
      className="flex flex-col bg-background"
      style={{ position: 'fixed', inset: 0, zIndex: 50 }}
    >
      {/* Top bar */}
      <div
        className="flex shrink-0 items-center justify-between border-b bg-background px-4"
        style={{ height: 60 }}
      >
        {/* Left */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(`/stores/${storeId}/themes`)}
            className="flex items-center gap-1 rounded px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            &larr; Themes
          </button>
          <div className="h-5 border-l" />
          <div className="flex items-center gap-1 rounded border bg-muted p-0.5">
            <button
              type="button"
              onClick={() => setMobilePreview(false)}
              title="Desktop"
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                !mobilePreview ? 'bg-background shadow text-foreground' : 'text-muted-foreground'
              }`}
            >
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setMobilePreview(true)}
              title="Mobile"
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                mobilePreview ? 'bg-background shadow text-foreground' : 'text-muted-foreground'
              }`}
            >
              Mobile
            </button>
          </div>
        </div>

        {/* Center message */}
        {topMsg ? (
          <p
            className={`text-xs font-medium ${
              topMsg.type === 'success' ? 'text-green-600' : 'text-destructive'
            }`}
          >
            {topMsg.text}
          </p>
        ) : null}

        {/* Right */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleDiscard()}
            disabled={discarding || !isDirty}
            className="rounded border px-3 py-1.5 text-sm font-medium hover:bg-muted transition-colors disabled:opacity-40"
          >
            {discarding ? 'Discarding…' : 'Discard'}
          </button>
          <button
            type="button"
            onClick={() => void handlePublish()}
            disabled={publishing}
            className="flex items-center gap-1.5 rounded bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {isDirty ? (
              <span className="inline-block h-2 w-2 rounded-full bg-green-300" />
            ) : null}
            {publishing ? 'Publishing…' : 'Publish'}
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left panel */}
        <div
          className="flex shrink-0 flex-col border-r bg-background"
          style={{ width: 280 }}
        >
          {/* Tabs */}
          <div className="flex shrink-0 border-b">
            {(['settings', 'widgets', 'options'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-3 text-xs font-medium capitalize transition-colors ${
                  activeTab === tab
                    ? 'border-b-2 border-primary text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="space-y-2 p-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-10 animate-pulse rounded bg-muted" />
                ))}
              </div>
            ) : loadError ? (
              <div className="p-4">
                <p className="text-xs text-destructive">{loadError}</p>
              </div>
            ) : (
              <div className="p-3">
                {activeTab === 'settings' ? renderSettingsTab() : null}
                {activeTab === 'widgets' ? renderWidgetsTab() : null}
                {activeTab === 'options' ? renderOptionsTab() : null}
              </div>
            )}
          </div>
        </div>

        {/* Preview */}
        <div className="flex flex-1 items-center justify-center overflow-hidden bg-gray-100">
          {mobilePreview ? (
            <div
              className="overflow-hidden rounded-[2rem] border-4 border-gray-800 bg-white shadow-2xl"
              style={{ width: 390, height: 'calc(100vh - 60px - 3rem)' }}
            >
              {previewUrl ? (
                <iframe
                  src={previewUrl}
                  className="h-full w-full border-0"
                  title="Storefront preview (mobile)"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  No store handle
                </div>
              )}
            </div>
          ) : previewUrl ? (
            <iframe
              src={previewUrl}
              className="h-full w-full border-0"
              title="Storefront preview"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
              {loading ? 'Loading…' : 'Store handle not configured'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
