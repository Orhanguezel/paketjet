// =============================================================
// FILE: src/navigation/sidebar/sidebar-items.ts
// PaketJet — Sidebar navigation (P2P Kargo Pazaryeri)
// =============================================================

import {
  BarChart3,
  Contact2,
  FolderTree,
  CreditCard,
  HardDrive,
  IdCard,
  Percent,
  ReceiptText,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Palette,
  Send,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  UserX,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { TranslateFn } from '@/i18n/translation-utils';
import { getAdminNavRoles } from '@/navigation/permissions';
import type { AdminNavKey } from '@/navigation/permissions';
import type { PanelRole } from '@/navigation/permissions';

export interface NavSubItem {
  title: string;
  url: string;
  icon?: LucideIcon;
  comingSoon?: boolean;
  newTab?: boolean;
  isNew?: boolean;
}

export interface NavMainItem {
  title: string;
  url: string;
  icon?: LucideIcon;
  subItems?: NavSubItem[];
  comingSoon?: boolean;
  newTab?: boolean;
  isNew?: boolean;
}

export interface NavGroup {
  id: number;
  label?: string;
  items: NavMainItem[];
}

export type AdminSidebarRole = PanelRole;

export type AdminNavItemKey = AdminNavKey;

export type AdminNavGroupKey = 'general' | 'listings' | 'finance' | 'support' | 'system';

export type AdminNavConfigItem = {
  key: AdminNavItemKey;
  url: string;
  icon?: LucideIcon;
  comingSoon?: boolean;
  roles?: AdminSidebarRole[];
};

export type AdminNavConfigGroup = {
  id: number;
  key: AdminNavGroupKey;
  items: AdminNavConfigItem[];
};

export const adminNavConfig: AdminNavConfigGroup[] = [
  {
    id: 1,
    key: 'general',
    items: [
      { key: 'dashboard', url: '/admin/dashboard', icon: LayoutDashboard },
      { key: 'users', url: '/admin/users', icon: Users },
      { key: 'carriers', url: '/admin/carriers', icon: Users },
      { key: 'identity', url: '/admin/identity', icon: IdCard },
      { key: 'account_deletions', url: '/admin/account-deletions', icon: UserX },
    ],
  },
  {
    id: 2,
    key: 'listings',
    items: [
      { key: 'ilanlar', url: '/admin/ilanlar', icon: Truck },
      { key: 'ilan_purchases', url: '/admin/ilan-purchases', icon: ReceiptText },
      { key: 'categories', url: '/admin/categories', icon: FolderTree },
    ],
  },
  {
    id: 3,
    key: 'finance',
    items: [
      { key: 'payments', url: '/admin/payments', icon: CreditCard },
      { key: 'credits', url: '/admin/credits', icon: Wallet },
      { key: 'disputes', url: '/admin/disputes', icon: MessageSquare },
      { key: 'pricing', url: '/admin/pricing', icon: Percent },
      { key: 'payment_settings', url: '/admin/payment-settings', icon: CreditCard },
      { key: 'wallets', url: '/admin/wallet', icon: Wallet },
      { key: 'reports', url: '/admin/reports', icon: BarChart3 },
    ],
  },
  {
    id: 4,
    key: 'support',
    items: [
      { key: 'support_tickets', url: '/admin/support', icon: MessageSquare },
      { key: 'faqs', url: '/admin/faqs', icon: MessageSquare },
      { key: 'pages', url: '/admin/pages', icon: FolderTree },
      { key: 'contacts', url: '/admin/contacts', icon: Contact2 },
      { key: 'email_templates', url: '/admin/email-templates', icon: Mail },
    ],
  },
  {
    id: 5,
    key: 'system',
    items: [
      { key: 'site_settings', url: '/admin/site-settings', icon: Settings },
      { key: 'storage', url: '/admin/storage', icon: HardDrive },
      { key: 'theme', url: '/admin/theme', icon: Palette },
      { key: 'telegram', url: '/admin/telegram', icon: Send },
      { key: 'audit', url: '/admin/audit', icon: MessageSquare },
    ],
  },
];

export const ADMIN_NAV_TITLE_KEY_PREFIX = 'admin.sidebar.items';
export const ADMIN_NAV_LEGACY_TITLE_KEY_PREFIX = 'admin.dashboard.items';
export const ADMIN_NAV_GROUP_LABEL_KEY_PREFIX = 'admin.sidebar.groups';

export type AdminNavCopy = {
  labels: Record<AdminNavGroupKey, string>;
  items: Record<AdminNavItemKey, string>;
};

const FALLBACK_GROUP_LABELS: Record<AdminNavGroupKey, string> = {
  general:  'Genel',
  listings: 'İlan Yönetimi',
  finance:  'Finans',
  support:  'Destek',
  system:   'Sistem',
};

const FALLBACK_TITLES: Record<AdminNavItemKey, string> = {
  support_tickets: 'Destek talepleri',
  faqs: 'Sık sorulan sorular',
  pages: 'Sayfalar ve yasal içerik',
  payments: 'Ödeme incelemeleri',
  credits: 'İlan alma hakları',
  dashboard: 'Genel bakış',
  ilanlar: 'İlanlar',
  ilan_purchases: 'İlan Satın Almaları',
  categories: 'Kategoriler',
  users: 'Kullanıcılar',
  carriers: 'Taşıyıcılar',
  identity: 'Kimlik doğrulama',
  account_deletions: 'Hesap silme talepleri',

  disputes: 'Anlaşmazlıklar',
  wallets: 'Eski TL arşivi',
  reports: 'Raporlar',
  contacts: 'İletişim',
  email_templates: 'E-posta Şablonları',
  site_settings: 'Site Ayarları',
  telegram: 'Telegram',
  theme: 'Tema',
  storage: 'Depolama',
  audit: 'Denetim',
  pricing: 'Fiyat Ayarları',
  payment_settings: 'Ödeme Ayarları',
};

export const ADMIN_NAV_ROUTE_MAP: Record<AdminNavItemKey, string> = adminNavConfig
  .flatMap((group) => group.items)
  .reduce(
    (acc, item) => {
      acc[item.key] = item.url;
      return acc;
    },
    {} as Record<AdminNavItemKey, string>,
  );

export function getAdminNavGroupLabelKey(groupKey: AdminNavGroupKey): `${typeof ADMIN_NAV_GROUP_LABEL_KEY_PREFIX}.${AdminNavGroupKey}` {
  return `${ADMIN_NAV_GROUP_LABEL_KEY_PREFIX}.${groupKey}`;
}

export function getAdminNavTitleKey(key: AdminNavItemKey): `${typeof ADMIN_NAV_TITLE_KEY_PREFIX}.${AdminNavItemKey}` {
  return `${ADMIN_NAV_TITLE_KEY_PREFIX}.${key}`;
}

export function getAdminLegacyNavTitleKey(
  key: AdminNavItemKey,
): `${typeof ADMIN_NAV_LEGACY_TITLE_KEY_PREFIX}.${AdminNavItemKey}` {
  return `${ADMIN_NAV_LEGACY_TITLE_KEY_PREFIX}.${key}`;
}

export function getAdminNavFallbackTitle(key: AdminNavItemKey): string {
  return FALLBACK_TITLES[key] || key;
}

export function getAdminNavFallbackGroupLabel(groupKey: AdminNavGroupKey): string {
  return FALLBACK_GROUP_LABELS[groupKey] || '';
}

export function getAdminNavUrl(key: AdminNavItemKey): string {
  return ADMIN_NAV_ROUTE_MAP[key];
}

export function buildAdminSidebarItems(
  copy?: Partial<AdminNavCopy> | null,
  t?: TranslateFn,
  role: AdminSidebarRole = 'admin',
): NavGroup[] {
  const translate = (key:string) => {const value=t?.(key as never) ?? '';return value===key||value.startsWith('admin.')?'':value;};
  const labels = copy?.labels ?? ({} as AdminNavCopy['labels']);
  const items  = copy?.items  ?? ({} as AdminNavCopy['items']);

  return adminNavConfig.map((group) => {
    const label =
      labels[group.key] ||
      translate(getAdminNavGroupLabelKey(group.key)) ||
      getAdminNavFallbackGroupLabel(group.key) ||
      '';

    return {
      id: group.id,
      label,
      items: group.items
        .filter((item) => {
          const allowed = item.roles ?? getAdminNavRoles(item.key);
          if (!allowed?.length) return role === 'admin';
          return allowed.includes(role);
        })
        .map((item) => {
          const title =
            (items[item.key]?.startsWith('admin.')?'':items[item.key]) ||
            translate(getAdminNavTitleKey(item.key)) ||
            translate(getAdminLegacyNavTitleKey(item.key)) ||
            getAdminNavFallbackTitle(item.key) ||
            item.key;

          return {
            title,
            url: item.url,
            icon: item.icon,
            comingSoon: item.comingSoon,
          };
        }),
    };
  }).filter((group) => group.items.length > 0);
}
