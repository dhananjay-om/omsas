'use client';
import { useState, useEffect } from 'react';
import type { ThemeSection, ThemeBanner, StoreThemeConfig } from '@/lib/theme';

interface Props {
  section: ThemeSection;
  storeHandle: string;
  themeConfig: StoreThemeConfig | null;
}

export default function SectionRenderer({ section, storeHandle, themeConfig }: Props) {
  switch (section.type) {
    case 'hero_banner':
      return <HeroBannerSection section={section} banners={themeConfig?.banners ?? []} />;
    case 'featured_products':
      return <FeaturedProductsSection section={section} storeHandle={storeHandle} />;
    case 'collection_grid':
      return <CollectionGridSection section={section} storeHandle={storeHandle} />;
    case 'newsletter_signup':
      return <NewsletterSection section={section} />;
    case 'trust_badges':
      return <TrustBadgesSection section={section} />;
    case 'text_block':
      return <TextBlockSection section={section} />;
    case 'image_with_text':
      return <ImageWithTextSection section={section} />;
    default:
      return null;
  }
}

// ── Hero Banner ────────────────────────────────────────────────────────────────

function HeroBannerSection({
  section,
  banners,
}: {
  section: ThemeSection;
  banners: ThemeBanner[];
}) {
  const [current, setCurrent] = useState(0);
  const activeBanners = banners.filter(b => b.is_active);

  useEffect(() => {
    if (!section.settings.autoplay || activeBanners.length <= 1) return;
    const ms = (Number(section.settings.interval) || 5) * 1000;
    const id = setInterval(() => setCurrent(c => (c + 1) % activeBanners.length), ms);
    return () => clearInterval(id);
  }, [activeBanners.length, section.settings.autoplay, section.settings.interval]);

  if (activeBanners.length === 0) {
    return (
      <div
        className="w-full h-64 flex items-center justify-center"
        style={{ background: 'var(--color-surface)' }}
      >
        <p style={{ color: 'var(--color-muted)' }}>
          Add slides in Theme Customizer &rarr; Widgets &rarr; Hero Banner
        </p>
      </div>
    );
  }

  const banner = activeBanners[current]!;
  const textAlign =
    banner.text_position === 'left'
      ? 'items-start'
      : banner.text_position === 'right'
        ? 'items-end'
        : 'items-center';

  return (
    <div className="relative w-full overflow-hidden" style={{ minHeight: '400px' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={banner.image_url}
        alt={banner.title ?? ''}
        className="w-full h-full object-cover absolute inset-0"
        style={{ minHeight: '400px' }}
      />
      <div
        className="absolute inset-0"
        style={{ backgroundColor: `rgba(0,0,0,${banner.overlay_opacity})` }}
      />
      <div
        className={`absolute inset-0 flex flex-col ${textAlign} justify-center px-8 md:px-16`}
        style={{ minHeight: '400px' }}
      >
        {banner.title && (
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">{banner.title}</h2>
        )}
        {banner.subtitle && (
          <p className="text-lg text-white/90 mb-6">{banner.subtitle}</p>
        )}
        {banner.cta_text && banner.cta_url && (
          <a
            href={banner.cta_url}
            className="inline-block px-6 py-3 rounded-lg font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            {banner.cta_text}
          </a>
        )}
      </div>
      {activeBanners.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {activeBanners.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-2 rounded-full transition-all ${i === current ? 'bg-white w-4' : 'bg-white/50 w-2'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Featured Products (title only — page owns product grid) ───────────────────

function FeaturedProductsSection({
  section,
  storeHandle: _storeHandle,
}: {
  section: ThemeSection;
  storeHandle: string;
}) {
  const title = (section.settings.title as string | undefined) || 'Featured Products';
  return (
    <div className="py-8 px-4 text-center">
      <h2
        className="text-2xl font-bold"
        style={{ color: 'var(--color-text)', fontFamily: 'var(--font-heading)' }}
      >
        {title}
      </h2>
    </div>
  );
}

// ── Collection Grid (title only — page owns collection grid) ──────────────────

function CollectionGridSection({
  section,
  storeHandle: _storeHandle,
}: {
  section: ThemeSection;
  storeHandle: string;
}) {
  const title = (section.settings.title as string | undefined) || 'Collections';
  return (
    <div className="py-8 px-4 text-center">
      <h2
        className="text-2xl font-bold"
        style={{ color: 'var(--color-text)', fontFamily: 'var(--font-heading)' }}
      >
        {title}
      </h2>
    </div>
  );
}

// ── Newsletter Signup ─────────────────────────────────────────────────────────

function NewsletterSection({ section }: { section: ThemeSection }) {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const title = (section.settings.title as string | undefined) || 'Stay in the loop';
  const subtitle =
    (section.settings.subtitle as string | undefined) || 'Subscribe for deals and updates.';
  const btnText = (section.settings.button_text as string | undefined) || 'Subscribe';

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (email.trim()) setSubmitted(true);
  }

  return (
    <div
      className="py-12 px-4 text-center"
      style={{ backgroundColor: 'var(--color-surface)' }}
    >
      <h2
        className="text-2xl font-bold mb-2"
        style={{ color: 'var(--color-text)', fontFamily: 'var(--font-heading)' }}
      >
        {title}
      </h2>
      <p className="text-sm mb-6" style={{ color: 'var(--color-muted)' }}>
        {subtitle}
      </p>
      {submitted ? (
        <p className="font-medium" style={{ color: 'var(--color-primary)' }}>
          Thanks for subscribing!
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="flex max-w-md mx-auto gap-2">
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="your@email.com"
            required
            className="flex-1 rounded-lg border px-4 py-2 text-sm focus:outline-none focus:ring-2"
            style={{
              borderColor: 'var(--color-border)',
              color: 'var(--color-text)',
              backgroundColor: 'var(--color-background)',
            }}
          />
          <button
            type="submit"
            className="px-5 py-2 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            {btnText}
          </button>
        </form>
      )}
    </div>
  );
}

// ── Trust Badges ──────────────────────────────────────────────────────────────

function TrustBadgesSection({ section }: { section: ThemeSection }) {
  const s = section.settings;
  const badges = (
    [
      s.show_shipping !== false && { icon: '🚚', text: 'Free Shipping' },
      s.show_returns !== false && { icon: '↩️', text: 'Easy Returns' },
      s.show_secure !== false && { icon: '🔒', text: 'Secure Payment' },
      s.show_cod !== false && { icon: '💵', text: 'Cash on Delivery' },
    ] as const
  ).filter((b): b is { icon: string; text: string } => Boolean(b));

  return (
    <div className="py-8 px-4" style={{ backgroundColor: 'var(--color-surface)' }}>
      <div className="max-w-4xl mx-auto flex flex-wrap justify-center gap-8">
        {badges.map(b => (
          <div
            key={b.text}
            className="flex items-center gap-2 text-sm font-medium"
            style={{ color: 'var(--color-text)' }}
          >
            <span className="text-xl">{b.icon}</span>
            <span>{b.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Text Block ────────────────────────────────────────────────────────────────

function TextBlockSection({ section }: { section: ThemeSection }) {
  const title = section.settings.title as string | undefined;
  const content = (section.settings.content as string | undefined) || '';
  const align = (section.settings.text_align as string | undefined) || 'center';

  return (
    <div className="py-10 px-6">
      <div className={`max-w-3xl mx-auto text-${align}`}>
        {title && (
          <h2
            className="text-2xl font-bold mb-4"
            style={{ color: 'var(--color-text)', fontFamily: 'var(--font-heading)' }}
          >
            {title}
          </h2>
        )}
        {content && (
          <p className="text-base leading-relaxed" style={{ color: 'var(--color-muted)' }}>
            {content}
          </p>
        )}
      </div>
    </div>
  );
}

// ── Image With Text ───────────────────────────────────────────────────────────

function ImageWithTextSection({ section }: { section: ThemeSection }) {
  const imageUrl = section.settings.image_url as string | undefined;
  const title = section.settings.title as string | undefined;
  const text = section.settings.text as string | undefined;
  const ctaText = section.settings.cta_text as string | undefined;
  const ctaUrl = section.settings.cta_url as string | undefined;
  const imagePosition = (section.settings.image_position as string | undefined) || 'left';

  const imgEl = imageUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageUrl}
      alt={title ?? ''}
      className="w-full h-64 object-cover rounded-lg"
    />
  ) : (
    <div
      className="w-full h-64 rounded-lg"
      style={{ backgroundColor: 'var(--color-surface)' }}
    />
  );

  const textEl = (
    <div className="flex flex-col justify-center py-4">
      {title && (
        <h2
          className="text-2xl font-bold mb-4"
          style={{ color: 'var(--color-text)', fontFamily: 'var(--font-heading)' }}
        >
          {title}
        </h2>
      )}
      {text && (
        <p className="text-base leading-relaxed mb-4" style={{ color: 'var(--color-muted)' }}>
          {text}
        </p>
      )}
      {ctaText && ctaUrl && (
        <a
          href={ctaUrl}
          className="inline-block self-start px-5 py-2 rounded-lg font-semibold text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          {ctaText}
        </a>
      )}
    </div>
  );

  return (
    <div className="py-12 px-6">
      <div className="max-w-5xl mx-auto grid gap-8 md:grid-cols-2">
        {imagePosition === 'right' ? (
          <>
            {textEl}
            {imgEl}
          </>
        ) : (
          <>
            {imgEl}
            {textEl}
          </>
        )}
      </div>
    </div>
  );
}
