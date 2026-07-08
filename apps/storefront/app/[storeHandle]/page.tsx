import { storefrontApi, type StorefrontCollection } from '@/lib/api';
import { getStoreThemeConfig } from '@/lib/theme';
import { HeroSlider } from '@/components/home/hero-slider';
import { CategoryBannerGrid } from '@/components/home/category-banner-grid';
import { ProductCarousel } from '@/components/home/product-carousel';

export default async function StorefrontHomePage({
  params,
}: {
  params: { storeHandle: string };
}) {
  const { storeHandle } = params;

  const [themeConfigResult, productsResult, collectionsResult] = await Promise.allSettled([
    getStoreThemeConfig(storeHandle),
    storefrontApi.listProducts(storeHandle, { limit: 10 }),
    storefrontApi.listCollections(storeHandle),
  ]);

  const themeConfig =
    themeConfigResult.status === 'fulfilled' ? themeConfigResult.value : null;

  const newArrivals =
    productsResult.status === 'fulfilled' ? productsResult.value.data : [];

  const collections: StorefrontCollection[] =
    collectionsResult.status === 'fulfilled' ? collectionsResult.value : [];

  const activeBanners = themeConfig?.banners?.filter(b => b.is_active) ?? [];

  /* Show "coming soon" only when everything is empty */
  if (newArrivals.length === 0 && collections.length === 0 && activeBanners.length === 0) {
    return (
      <div className="py-32 text-center">
        <h2 className="text-xl font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
          Store coming soon
        </h2>
        <p style={{ color: 'var(--color-muted)' }}>
          Products and collections will appear here once the store is set up.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* 1. Full-width hero slider */}
      <HeroSlider banners={activeBanners} storeHandle={storeHandle} />

      {/* 2. Category banners — first 2 collections */}
      {collections.length > 0 && (
        <div className="px-4 py-8 max-w-[var(--max-width,1200px)] mx-auto">
          <CategoryBannerGrid
            collections={collections.slice(0, 2)}
            storeHandle={storeHandle}
          />
        </div>
      )}

      {/* 3. New Arrivals carousel */}
      {newArrivals.length > 0 && (
        <div className="px-4 py-8 max-w-[var(--max-width,1200px)] mx-auto">
          <ProductCarousel
            products={newArrivals}
            storeHandle={storeHandle}
            title="New Arrivals"
          />
        </div>
      )}

      {/* 4. Category banners — next 2 collections (collections 3 & 4) */}
      {collections.length > 2 && (
        <div className="px-4 py-8 max-w-[var(--max-width,1200px)] mx-auto">
          <CategoryBannerGrid
            collections={collections.slice(2, 4)}
            storeHandle={storeHandle}
          />
        </div>
      )}
    </>
  );
}
