'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Rocket,
  Store,
  CreditCard,
  Users,
  Settings,
  ShoppingCart,
  BarChart2,
  UserCheck,
  Package,
  FolderOpen,
  FileText,
  ImageIcon,
  BookOpen,
  Navigation2,
  Tag,
  Megaphone,
  Truck,
  Globe,
  Palette,
  Wrench,
  Receipt,
  FileSpreadsheet,
  Webhook,
} from 'lucide-react';

import { cn } from '@/lib/utils';

const STORE_UUID_RE = /^\/stores\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;

function extractStoreId(pathname: string): string | null {
  return STORE_UUID_RE.exec(pathname)?.[1] ?? null;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const WORKSPACE_NAV: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/stores', label: 'My Stores', icon: Store },
  { href: '/onboarding', label: 'Onboarding', icon: Rocket },
];

const ACCOUNT_NAV: NavItem[] = [
  { href: '/billing', label: 'Billing', icon: CreditCard },
  { href: '/team', label: 'Team', icon: Users },
  { href: '/settings/mfa', label: 'Settings', icon: Settings },
];

const COMMERCE_NAV = (id: string): NavItem[] => [
  { href: `/stores/${id}/orders`, label: 'Orders', icon: ShoppingCart },
  { href: `/stores/${id}/reports`, label: 'Reports', icon: BarChart2 },
  { href: `/stores/${id}/customers`, label: 'Customers', icon: UserCheck },
];

const CATALOG_NAV = (id: string): NavItem[] => [
  { href: `/stores/${id}/products`, label: 'Products', icon: Package },
  { href: `/stores/${id}/collections`, label: 'Collections', icon: FolderOpen },
];

const CONTENT_NAV = (id: string): NavItem[] => [
  { href: `/stores/${id}/pages`, label: 'Pages', icon: FileText },
  { href: `/stores/${id}/banners`, label: 'Banners', icon: ImageIcon },
  { href: `/stores/${id}/blog`, label: 'Blog', icon: BookOpen },
  { href: `/stores/${id}/menus`, label: 'Menus', icon: Navigation2 },
  { href: `/stores/${id}/discounts`, label: 'Discounts', icon: Tag },
  { href: `/stores/${id}/campaigns`, label: 'Campaigns', icon: Megaphone },
];

const CONFIG_NAV = (id: string): NavItem[] => [
  { href: `/stores/${id}/shipping`, label: 'Shipping', icon: Truck },
  { href: `/stores/${id}/domains`, label: 'Domains', icon: Globe },
  { href: `/stores/${id}/themes`, label: 'Themes', icon: Palette },
  { href: `/stores/${id}/settings`, label: 'Settings', icon: Wrench },
  { href: `/stores/${id}/settings/tax`, label: 'Tax Settings', icon: Receipt },
  { href: `/stores/${id}/reports/gst`, label: 'GST Report', icon: FileSpreadsheet },
  { href: `/stores/${id}/webhooks`, label: 'Webhooks', icon: Webhook },
];

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const isActive =
    item.href === '/dashboard' || item.href === '/settings/mfa'
      ? pathname === item.href
      : pathname.startsWith(item.href);

  return (
    <Link
      href={item.href}
      className={cn(
        'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors border-l-2',
        isActive
          ? 'border-orange-600 bg-orange-50 text-orange-700'
          : 'border-transparent text-gray-400 hover:bg-gray-800 hover:text-gray-100',
      )}
    >
      <item.icon className="h-4 w-4 shrink-0" />
      {item.label}
    </Link>
  );
}

function NavGroup({ label, items, pathname }: { label: string; items: NavItem[]; pathname: string }) {
  return (
    <div className="space-y-0.5">
      <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-gray-600">
        {label}
      </p>
      {items.map((item) => (
        <NavLink key={item.href} item={item} pathname={pathname} />
      ))}
    </div>
  );
}

export function Nav() {
  const pathname = usePathname();
  const storeId = extractStoreId(pathname);

  return (
    <nav className="flex flex-col gap-4 px-2" aria-label="Main navigation">
      <NavGroup label="Workspace" items={WORKSPACE_NAV} pathname={pathname} />
      <NavGroup label="Account" items={ACCOUNT_NAV} pathname={pathname} />
      {storeId ? (
        <>
          <div className="border-t border-gray-800 pt-3">
            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-wider text-gray-600">
              Current Store
            </p>
          </div>
          <NavGroup label="Commerce" items={COMMERCE_NAV(storeId)} pathname={pathname} />
          <NavGroup label="Catalog" items={CATALOG_NAV(storeId)} pathname={pathname} />
          <NavGroup label="Content & Marketing" items={CONTENT_NAV(storeId)} pathname={pathname} />
          <NavGroup label="Store Config" items={CONFIG_NAV(storeId)} pathname={pathname} />
        </>
      ) : null}
    </nav>
  );
}
