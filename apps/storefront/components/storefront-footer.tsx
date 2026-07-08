import Link from 'next/link';

interface Props {
  storeHandle: string;
}

interface FooterLink {
  label: string;
  href: string;
}

interface FooterColumn {
  title: string;
  links: FooterLink[];
}

const columns = (storeHandle: string): FooterColumn[] => [
  {
    title: 'Information',
    links: [
      { label: 'About Us', href: `/${storeHandle}/pages/about-us` },
      { label: 'Contact Us', href: `/${storeHandle}/pages/contact-us` },
      { label: 'Blog', href: `/${storeHandle}/blogs` },
    ],
  },
  {
    title: 'Policies',
    links: [
      { label: 'Refund Policy', href: `/${storeHandle}/pages/refund-policy` },
      { label: 'Return Policy', href: `/${storeHandle}/pages/return-policy` },
      { label: 'Privacy Policy', href: `/${storeHandle}/pages/privacy-policy` },
      { label: 'Terms of Service', href: `/${storeHandle}/pages/terms` },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'My Account', href: `/${storeHandle}/account` },
      { label: 'My Orders', href: `/${storeHandle}/account/orders` },
      { label: 'Track Order', href: `/${storeHandle}/track` },
    ],
  },
];

export function StorefrontFooter({ storeHandle }: Props) {
  return (
    <footer
      className="w-full border-t"
      style={{
        backgroundColor: 'var(--color-background)',
        borderColor: 'var(--color-border, #e5e5e5)',
      }}
    >
      <div
        className="px-6 pt-10 pb-8"
        style={{ maxWidth: 'var(--max-width, 1200px)', margin: '0 auto' }}
      >
        {/* 4-column grid: company | information | policies | account */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
          {/* Company column */}
          <div className="col-span-2 sm:col-span-1">
            <Link
              href={`/${storeHandle}`}
              className="inline-block mb-3 text-base font-bold tracking-tight leading-none focus-visible:outline focus-visible:outline-2 focus-visible:rounded"
              style={{
                color: 'var(--color-primary)',
                fontFamily: 'var(--font-heading, inherit)',
              }}
            >
              Store
            </Link>
            <p
              className="text-sm leading-relaxed max-w-[220px]"
              style={{ color: 'var(--color-muted)' }}
            >
              Your one-stop destination for quality products delivered fast
              across India.
            </p>
          </div>

          {/* Link columns */}
          {columns(storeHandle).map((col) => (
            <div key={col.title}>
              <h3
                className="text-[11px] font-semibold uppercase tracking-wider mb-4"
                style={{ color: 'var(--color-text)' }}
              >
                {col.title}
              </h3>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm leading-snug transition-opacity hover:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:rounded"
                      style={{ color: 'var(--color-muted)' }}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div
        className="border-t px-6 py-4"
        style={{ borderColor: 'var(--color-border, #e5e5e5)' }}
      >
        <p
          className="text-center text-xs"
          style={{ color: 'var(--color-muted)' }}
        >
          &copy; 2026 Powered by OMS SaaS. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
