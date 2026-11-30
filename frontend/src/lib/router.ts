import type { PageKey } from '../types';

export const PAGE_PATHS: Record<PageKey, string> = {
  overview: '/operasyon',
  shipments: '/sevkiyatlar',
  'risk-analysis': '/risk-analizi',
  recommendations: '/ai-onerileri',
  'live-map': '/harita',
  reports: '/raporlar',
  alerts: '/uyarilar',
};

const PATH_TO_PAGE = new Map<string, PageKey>([
  ['/', 'overview'],
  ['/operasyon', 'overview'],
  ['/sevkiyatlar', 'shipments'],
  ['/risk-analizi', 'risk-analysis'],
  ['/ai-onerileri', 'recommendations'],
  ['/harita', 'live-map'],
  ['/raporlar', 'reports'],
  ['/uyarilar', 'alerts'],
]);

export function normalizePathname(pathname: string): string {
  const trimmed = pathname.trim();
  if (!trimmed || trimmed === '/') return '/';
  return trimmed.replace(/\/+$/, '').toLowerCase();
}

export function resolvePageFromPathname(pathname: string): PageKey | null {
  return PATH_TO_PAGE.get(normalizePathname(pathname)) ?? null;
}

export function getPagePath(page: PageKey): string {
  return PAGE_PATHS[page];
}
