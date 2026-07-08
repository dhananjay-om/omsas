import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { storefrontApi } from '@/lib/api';

export async function generateMetadata({
  params,
}: {
  params: { storeHandle: string; handle: string };
}): Promise<Metadata> {
  try {
    const post = await storefrontApi.getBlogPost(
      params.storeHandle,
      params.handle,
    );
    return {
      title: post.title,
      description: post.excerpt ?? undefined,
    };
  } catch {
    return {};
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: { storeHandle: string; handle: string };
}) {
  const { storeHandle, handle } = params;

  let post: Awaited<ReturnType<typeof storefrontApi.getBlogPost>> | null =
    null;

  try {
    post = await storefrontApi.getBlogPost(storeHandle, handle);
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') {
      notFound();
    }
    notFound();
  }

  if (!post) notFound();

  return (
    <article className="py-12 max-w-2xl mx-auto">
      <Link
        href={`/${storeHandle}/blogs`}
        className="text-sm hover:opacity-70 mb-6 block"
        style={{ color: 'var(--color-muted)' }}
      >
        ← Back to Blog
      </Link>

      {post.cover_image_url && (
        <div className="aspect-video w-full overflow-hidden rounded-xl mb-8">
          <img
            src={post.cover_image_url}
            alt={post.title}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      <h1
        className="text-3xl font-bold font-heading mb-4"
        style={{ color: 'var(--color-text)' }}
      >
        {post.title}
      </h1>

      <div
        className="flex items-center gap-2 text-sm mb-8"
        style={{ color: 'var(--color-muted)' }}
      >
        <span>By {post.author}</span>
        {post.published_at && (
          <>
            <span>·</span>
            <time dateTime={post.published_at}>
              {new Date(post.published_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </time>
          </>
        )}
      </div>

      {post.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-8">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="text-xs px-2 py-1 rounded-full"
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

      <div
        className="prose prose-sm max-w-none"
        style={{ color: 'var(--color-text)' }}
        dangerouslySetInnerHTML={{
          __html: post.excerpt ?? '<p>No content available.</p>',
        }}
      />
    </article>
  );
}
