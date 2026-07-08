import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { storefrontApi } from '@/lib/api';

export async function generateMetadata({
  params,
}: {
  params: { storeHandle: string; handle: string };
}): Promise<Metadata> {
  try {
    const page = await storefrontApi.getPage(params.storeHandle, params.handle);
    return {
      title: page.seo_title ?? page.title,
      description: page.seo_description ?? undefined,
    };
  } catch {
    return {};
  }
}

export default async function CmsPage({
  params,
}: {
  params: { storeHandle: string; handle: string };
}) {
  const { storeHandle, handle } = params;

  let page: Awaited<ReturnType<typeof storefrontApi.getPage>> | null = null;

  try {
    page = await storefrontApi.getPage(storeHandle, handle);
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') {
      notFound();
    }
    notFound();
  }

  if (!page) notFound();

  return (
    <article className="py-12 max-w-2xl mx-auto">
      <h1
        className="text-3xl font-bold font-heading mb-8"
        style={{ color: 'var(--color-text)' }}
      >
        {page.title}
      </h1>
      {page.body_html ? (
        <div
          className="prose prose-sm max-w-none"
          style={{ color: 'var(--color-text)' }}
          dangerouslySetInnerHTML={{ __html: page.body_html }}
        />
      ) : (
        <p style={{ color: 'var(--color-muted)' }}>
          This page has no content yet.
        </p>
      )}
    </article>
  );
}
