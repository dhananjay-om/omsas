import type { ReactNode } from 'react';
import { getStoreThemeConfig, buildCssVars, buildGoogleFontUrl } from '@/lib/theme';
import { ThemeProvider } from '@/lib/theme-context';
import { StorefrontHeader } from '@/components/storefront-header';
import { StorefrontFooter } from '@/components/storefront-footer';
import { MobileNav } from '@/components/mobile-nav';
import { fetchStoreMenu } from '@/lib/api';

export default async function StoreLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: { storeHandle: string };
}) {
  const themeConfig = await getStoreThemeConfig(params.storeHandle);
  const cssVars = buildCssVars(themeConfig);
  const googleFontUrl = buildGoogleFontUrl(themeConfig);
  const header = themeConfig?.settings?.header;
  const isSticky = header?.sticky_header !== false;
  const mainMenuResult = await fetchStoreMenu(params.storeHandle, 'main-navigation').catch(() => null);
  const navItems = mainMenuResult?.items ?? [];

  return (
    <ThemeProvider value={themeConfig}>
      <style dangerouslySetInnerHTML={{ __html: `:root { ${cssVars} }` }} />
      {themeConfig?.custom_css && (
        <style dangerouslySetInnerHTML={{ __html: themeConfig.custom_css }} />
      )}
      {googleFontUrl && (
        <>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link href={googleFontUrl} rel="stylesheet" />
        </>
      )}

      {/* Announcement bar */}
      {header?.show_announcement_bar && header.announcement_text && (
        <div
          className="w-full py-2 text-center text-sm font-medium text-white"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          {header.announcement_text}
        </div>
      )}

      <div
        className="min-h-screen flex flex-col"
        style={{ backgroundColor: 'var(--color-background)' }}
      >
        <MobileNav
          storeHandle={params.storeHandle}
          logoUrl={themeConfig?.settings?.header?.logo_url ?? null}
          navItems={navItems}
        />
        <StorefrontHeader
          storeHandle={params.storeHandle}
          headerStyle={isSticky ? 'sticky' : 'fixed'}
          themeConfig={themeConfig}
        />
        <main
          className="flex-1 px-4"
          style={{
            maxWidth: 'var(--max-width)',
            margin: '0 auto',
            width: '100%',
          }}
        >
          {children}
        </main>
        <StorefrontFooter storeHandle={params.storeHandle} />
      </div>
    </ThemeProvider>
  );
}
