'use client';

import { usePathname } from 'next/navigation';

interface TopbarProps {
  email: string;
  fullName: string;
  mfaEnabled: boolean;
  onSignOut: () => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function buildBreadcrumb(pathname: string): string {
  const segments = pathname.replace(/^\//, '').split('/');
  const readable = segments.map((seg) => {
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(seg)) return null;
    return seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, ' ');
  });
  return readable.filter(Boolean).join(' / ') || 'Dashboard';
}

export function Topbar({ email, fullName, mfaEnabled, onSignOut }: TopbarProps) {
  const pathname = usePathname();
  const breadcrumb = buildBreadcrumb(pathname);
  const initials = getInitials(fullName || email);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b bg-white px-6">
      <div className="text-sm font-medium text-gray-700">{breadcrumb}</div>
      <div className="flex items-center gap-3">
        {!mfaEnabled ? (
          <a
            href="/settings/mfa"
            className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 hover:bg-amber-200"
          >
            Enable 2FA
          </a>
        ) : null}
        <div
          className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-600 text-xs font-bold text-white"
          title={email}
        >
          {initials}
        </div>
        <span className="hidden text-sm text-gray-500 sm:block">{email}</span>
        <button
          onClick={onSignOut}
          className="rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-orange-300 hover:text-orange-700"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
