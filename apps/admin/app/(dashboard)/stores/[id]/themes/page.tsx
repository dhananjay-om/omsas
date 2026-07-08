'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { readAccessToken } from '@/lib/sdk';

// ---- Types ---------------------------------------------------------------

interface Theme {
  id: string;
  slug: string;
  name: string;
  description: string;
  thumbnail_url: string | null;
  preview_url: string | null;
  version: string;
  is_default: boolean;
  config_schema: Record<string, unknown>;
}

interface StoreTheme {
  id: string;
  store_id: string;
  theme_id: string;
  is_active: boolean;
  customizations: Record<string, unknown>;
  published_customizations: Record<string, unknown>;
  sections_config: Record<string, unknown[]>;
  custom_css: string | null;
  published_at: string | null;
}

type ActiveThemeResponse = StoreTheme & { theme: Theme };

interface LibraryTheme extends Theme {
  installed: boolean;
  store_theme: StoreTheme | null;
}

// ---- API helper ----------------------------------------------------------

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';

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

// ---- Color preview -------------------------------------------------------

function ThemeColorPreview({
  schema,
  name,
}: {
  schema: Record<string, unknown>;
  name: string;
}) {
  const colors = (schema.colors ?? {}) as Record<string, unknown>;
  const primary = (colors.primary as string | undefined) ?? '#6366f1';
  const secondary = (colors.secondary as string | undefined) ?? '#f59e0b';
  const bg = (colors.background as string | undefined) ?? '#f8fafc';
  const accent = (colors.accent as string | undefined) ?? '#10b981';

  return (
    <div
      className="relative h-40 w-full overflow-hidden flex flex-col items-center justify-center gap-3"
      style={{ backgroundColor: bg }}
    >
      {/* background tint */}
      <div className="absolute inset-0 opacity-10" style={{ backgroundColor: primary }} />

      {/* simulated nav bar */}
      <div
        className="absolute top-0 left-0 right-0 h-6 flex items-center px-3 gap-2"
        style={{ backgroundColor: primary }}
      >
        <div className="h-2 w-10 rounded-sm bg-white opacity-70" />
        <div className="flex-1" />
        <div className="h-1.5 w-4 rounded-sm bg-white opacity-50" />
        <div className="h-1.5 w-4 rounded-sm bg-white opacity-50" />
      </div>

      {/* color chips */}
      <div className="relative flex gap-2 mt-4">
        <div className="h-7 w-14 rounded shadow-sm" style={{ backgroundColor: primary }} />
        <div className="h-7 w-10 rounded shadow-sm" style={{ backgroundColor: secondary }} />
        <div className="h-7 w-6 rounded shadow-sm" style={{ backgroundColor: accent }} />
      </div>

      <span
        className="relative text-xs font-bold uppercase tracking-widest"
        style={{ color: primary }}
      >
        {name}
      </span>
    </div>
  );
}

// ---- Main Page -----------------------------------------------------------

export default function ThemesPage() {
  const { id: storeId } = useParams<{ id: string }>();

  const [library, setLibrary] = useState<LibraryTheme[]>([]);
  const [activeData, setActiveData] = useState<ActiveThemeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [actioningId, setActioningId] = useState<string | null>(null);

  const base = `${API}/api/v1/stores/${storeId}/theme`;

  function load() {
    const token = readAccessToken();
    if (!token) return;
    setLoading(true);
    setError(null);

    Promise.all([
      themeFetch<LibraryTheme[]>('GET', `${base}/library`, token),
      themeFetch<ActiveThemeResponse>('GET', base, token).catch(() => null),
    ])
      .then(([lib, active]) => {
        setLibrary(lib ?? []);
        setActiveData(active);
      })
      .catch((err: Error) => setError(err.message ?? 'Failed to load themes'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  async function handleInstall(themeId: string) {
    const token = readAccessToken();
    if (!token) return;
    setActioningId(themeId);
    setActionError(null);
    setSuccessMsg(null);
    try {
      await themeFetch<StoreTheme>('POST', `${base}/install`, token, { theme_id: themeId });
      setSuccessMsg('Theme installed. You can now activate it.');
      load();
    } catch (err) {
      setActionError((err as Error).message ?? 'Failed to install theme');
    } finally {
      setActioningId(null);
    }
  }

  async function handleActivate(storeThemeId: string) {
    const token = readAccessToken();
    if (!token) return;
    setActioningId(storeThemeId);
    setActionError(null);
    setSuccessMsg(null);
    try {
      await themeFetch<StoreTheme>('POST', `${base}/${storeThemeId}/activate`, token);
      setSuccessMsg('Theme activated successfully.');
      load();
    } catch (err) {
      setActionError((err as Error).message ?? 'Failed to activate theme');
    } finally {
      setActioningId(null);
    }
  }

  const activeTheme = activeData;
  const hasUnpublished = activeData
    ? JSON.stringify(activeData.customizations) !== JSON.stringify(activeData.published_customizations)
    : false;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Themes</h1>
      </div>

      {error ? <Alert variant="destructive">{error}</Alert> : null}
      {actionError ? <Alert variant="destructive">{actionError}</Alert> : null}
      {successMsg ? (
        <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {successMsg}
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-6">
          <div className="h-52 animate-pulse rounded-xl bg-muted" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* ── Active Theme ─────────────────────────────────────────── */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Active Theme
            </h2>

            {activeTheme ? (
              <div className="rounded-xl border bg-card p-6 space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-green-700">
                    {activeTheme.theme.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    v{activeTheme.theme.version}
                  </span>
                  {hasUnpublished ? (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                      Unpublished changes
                    </span>
                  ) : null}
                </div>

                {/* Laptop mockup */}
                <div className="flex justify-center py-2">
                  <div className="relative">
                    <div className="w-72 overflow-hidden rounded-t-lg border-[3px] border-gray-300 bg-gray-100 shadow-lg">
                      <div className="flex items-center gap-1.5 bg-gray-200 px-3 py-1.5">
                        <div className="h-2 w-2 rounded-full bg-red-400" />
                        <div className="h-2 w-2 rounded-full bg-yellow-400" />
                        <div className="h-2 w-2 rounded-full bg-green-400" />
                      </div>
                      <div className="h-36 overflow-hidden">
                        <ThemeColorPreview
                          schema={activeTheme.theme.config_schema}
                          name={activeTheme.theme.name}
                        />
                      </div>
                    </div>
                    <div className="-ml-3 h-2 w-[calc(100%+24px)] rounded-b-sm bg-gray-300" />
                    <div className="-ml-8 h-1 w-[calc(100%+64px)] rounded-b-xl bg-gray-200" />
                  </div>
                </div>

                <div className="flex justify-center">
                  <Link href={`/stores/${storeId}/customize`}>
                    <Button>Customize &rarr;</Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border bg-card p-8 text-center">
                <p className="text-muted-foreground">
                  No active theme. Install and activate one from the library below.
                </p>
              </div>
            )}
          </div>

          {/* ── Theme Library ────────────────────────────────────────── */}
          <div className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Theme Library
            </h2>

            {library.length === 0 ? (
              <div className="rounded-xl border bg-card p-10 text-center">
                <p className="text-muted-foreground">No themes available in the library.</p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {library.map((theme) => {
                  const isActive = activeTheme?.theme_id === theme.id;
                  const isInstalled = theme.installed;
                  const storeTheme = theme.store_theme;

                  return (
                    <div
                      key={theme.id}
                      className="overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md"
                    >
                      <ThemeColorPreview schema={theme.config_schema} name={theme.name} />

                      <div className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{theme.name}</p>
                            <p className="text-xs text-muted-foreground">v{theme.version}</p>
                          </div>
                          {isActive ? (
                            <span className="shrink-0 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700">
                              Active
                            </span>
                          ) : isInstalled ? (
                            <span className="shrink-0 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                              Installed
                            </span>
                          ) : null}
                        </div>

                        {theme.description ? (
                          <p className="line-clamp-2 text-xs text-muted-foreground">
                            {theme.description}
                          </p>
                        ) : null}

                        <div className="flex flex-wrap gap-2 pt-1">
                          {isActive ? (
                            <Link href={`/stores/${storeId}/customize`}>
                              <Button size="sm" variant="outline">
                                Customize
                              </Button>
                            </Link>
                          ) : isInstalled && storeTheme ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={actioningId === storeTheme.id}
                              onClick={() => void handleActivate(storeTheme.id)}
                            >
                              {actioningId === storeTheme.id ? '…' : 'Activate'}
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              disabled={actioningId === theme.id}
                              onClick={() => void handleInstall(theme.id)}
                            >
                              {actioningId === theme.id ? '…' : 'Install'}
                            </Button>
                          )}

                          {theme.preview_url ? (
                            <a
                              href={theme.preview_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-8 items-center justify-center gap-1 rounded-md border px-3 text-xs font-medium transition-colors hover:bg-muted"
                            >
                              Preview &#8599;
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
