import Link from 'next/link';
import { storefrontApi } from '@/lib/api';

export default async function CollectionsPage({
  params,
}: {
  params: { storeHandle: string };
}) {
  const { storeHandle } = params;

  let collections: Awaited<
    ReturnType<typeof storefrontApi.listCollections>
  > = [];
  let error = false;

  try {
    collections = await storefrontApi.listCollections(storeHandle);
  } catch {
    error = true;
  }

  return (
    <div className="py-12">
      <h1
        className="text-3xl font-bold font-heading mb-8"
        style={{ color: 'var(--color-text)' }}
      >
        Collections
      </h1>

      {error && (
        <p style={{ color: 'var(--color-muted)' }}>
          Unable to load collections at this time.
        </p>
      )}

      {!error && collections.length === 0 && (
        <div className="py-24 text-center">
          <p style={{ color: 'var(--color-muted)' }}>
            No collections available yet.
          </p>
        </div>
      )}

      {collections.length > 0 && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
          {collections.map((col) => (
            <Link
              key={col.id}
              href={`/${storeHandle}/collections/${col.handle}`}
              className="group block rounded-xl border overflow-hidden hover:shadow-md transition-shadow"
              style={{ borderColor: 'var(--color-muted)' }}
            >
              {col.image_url ? (
                <div className="aspect-video w-full overflow-hidden">
                  <img
                    src={col.image_url}
                    alt={col.name}
                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                  />
                </div>
              ) : (
                <div
                  className="aspect-video w-full flex items-center justify-center text-sm"
                  style={{
                    backgroundColor: '#f3f4f6',
                    color: 'var(--color-muted)',
                  }}
                >
                  No image
                </div>
              )}
              <div className="p-4">
                <h3
                  className="font-semibold font-heading"
                  style={{ color: 'var(--color-text)' }}
                >
                  {col.name}
                </h3>
                {col.description && (
                  <p
                    className="text-sm mt-1 line-clamp-2"
                    style={{ color: 'var(--color-muted)' }}
                  >
                    {col.description}
                  </p>
                )}
                {col.products_count !== undefined && (
                  <p
                    className="text-xs mt-2"
                    style={{ color: 'var(--color-muted)' }}
                  >
                    {col.products_count} products
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
