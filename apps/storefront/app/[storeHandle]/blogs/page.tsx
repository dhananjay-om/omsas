import Link from 'next/link';
import { storefrontApi } from '@/lib/api';

const LIMIT = 9;

export default async function BlogListPage({
  params,
  searchParams,
}: {
  params: { storeHandle: string };
  searchParams: { page?: string };
}) {
  const { storeHandle } = params;
  const page = Number(searchParams.page ?? '1');

  let result: Awaited<
    ReturnType<typeof storefrontApi.listBlogPosts>
  > | null = null;
  let error = false;

  try {
    result = await storefrontApi.listBlogPosts(storeHandle, {
      page,
      limit: LIMIT,
    });
  } catch {
    error = true;
  }

  const posts = result?.data ?? [];
  const total = result?.meta.total ?? 0;
  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="py-12">
      <h1
        className="text-3xl font-bold font-heading mb-8"
        style={{ color: 'var(--color-text)' }}
      >
        Blog
      </h1>

      {error && (
        <p style={{ color: 'var(--color-muted)' }}>
          Unable to load blog posts at this time.
        </p>
      )}

      {!error && posts.length === 0 && (
        <div className="py-24 text-center">
          <p style={{ color: 'var(--color-muted)' }}>
            No blog posts published yet.
          </p>
        </div>
      )}

      {posts.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/${storeHandle}/blogs/${post.handle}`}
                className="group block rounded-xl border overflow-hidden hover:shadow-md transition-shadow"
                style={{ borderColor: 'var(--color-muted)' }}
              >
                {post.cover_image_url ? (
                  <div className="aspect-video w-full overflow-hidden">
                    <img
                      src={post.cover_image_url}
                      alt={post.title}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <div
                    className="aspect-video w-full"
                    style={{ backgroundColor: '#f3f4f6' }}
                  />
                )}
                <div className="p-4">
                  <h2
                    className="font-semibold font-heading mb-1 line-clamp-2"
                    style={{ color: 'var(--color-text)' }}
                  >
                    {post.title}
                  </h2>
                  {post.excerpt && (
                    <p
                      className="text-sm line-clamp-2 mb-3"
                      style={{ color: 'var(--color-muted)' }}
                    >
                      {post.excerpt}
                    </p>
                  )}
                  <div
                    className="flex items-center gap-2 text-xs"
                    style={{ color: 'var(--color-muted)' }}
                  >
                    <span>{post.author}</span>
                    {post.published_at && (
                      <>
                        <span>·</span>
                        <time dateTime={post.published_at}>
                          {new Date(post.published_at).toLocaleDateString(
                            'en-US',
                            {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            },
                          )}
                        </time>
                      </>
                    )}
                  </div>
                  {post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {post.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="text-xs px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: '#f3f4f6',
                            color: 'var(--color-muted)',
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-12">
              {page > 1 && (
                <Link
                  href={`/${storeHandle}/blogs?page=${page - 1}`}
                  className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium hover:opacity-80"
                  style={{
                    borderColor: 'var(--color-muted)',
                    color: 'var(--color-text)',
                  }}
                >
                  Previous
                </Link>
              )}
              <span
                className="text-sm"
                style={{ color: 'var(--color-muted)' }}
              >
                Page {page} of {totalPages}
              </span>
              {page < totalPages && (
                <Link
                  href={`/${storeHandle}/blogs?page=${page + 1}`}
                  className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium hover:opacity-80"
                  style={{
                    borderColor: 'var(--color-muted)',
                    color: 'var(--color-text)',
                  }}
                >
                  Next
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
